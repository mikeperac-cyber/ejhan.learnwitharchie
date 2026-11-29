-- Learn with Archie - Supabase Schema
-- Run this in the Supabase SQL editor

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  display_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Study sessions table
CREATE TABLE IF NOT EXISTS public.study_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_id TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL,
  pomodoro_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Timer results table
CREATE TABLE IF NOT EXISTS public.timer_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_id TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ NOT NULL,
  duration_minutes INTEGER NOT NULL,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Topic attempts table
CREATE TABLE IF NOT EXISTS public.topic_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_id TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL,
  correct BOOLEAN NOT NULL,
  accuracy NUMERIC(5, 4) NOT NULL,
  mastery_before NUMERIC(5, 4) NOT NULL,
  mastery_after NUMERIC(5, 4) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Mastery states table
CREATE TABLE IF NOT EXISTS public.mastery_states (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_id TEXT NOT NULL,
  probability NUMERIC(5, 4) NOT NULL DEFAULT 0.2,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  attempts INTEGER NOT NULL DEFAULT 0,
  UNIQUE (user_id, topic_id)
);

-- SM-2 cards table
CREATE TABLE IF NOT EXISTS public.sm2_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  topic_id TEXT NOT NULL,
  easiness_factor NUMERIC(5, 2) NOT NULL DEFAULT 2.5,
  interval_days INTEGER NOT NULL DEFAULT 0,
  repetitions INTEGER NOT NULL DEFAULT 0,
  due_date TIMESTAMPTZ NOT NULL,
  last_reviewed_at TIMESTAMPTZ,
  UNIQUE (user_id, topic_id)
);

-- AI response cache table (persistent caching)
CREATE TABLE IF NOT EXISTS public.ai_response_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cache_key TEXT NOT NULL UNIQUE,
  response TEXT NOT NULL,
  mode TEXT NOT NULL,
  topic_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  hit_count INTEGER NOT NULL DEFAULT 0,
  last_hit_at TIMESTAMPTZ
);

-- AI usage analytics table
CREATE TABLE IF NOT EXISTS public.ai_usage_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  mode TEXT NOT NULL,
  topic_id TEXT,
  cache_hit BOOLEAN NOT NULL DEFAULT FALSE,
  tokens_used INTEGER,
  cost_usd NUMERIC(12, 8),
  provider TEXT,
  model TEXT,
  input_tokens INTEGER,
  output_tokens INTEGER,
  reservation_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.ai_usage_analytics
  ALTER COLUMN cost_usd TYPE NUMERIC(12, 8) USING cost_usd::NUMERIC(12, 8),
  ADD COLUMN IF NOT EXISTS provider TEXT,
  ADD COLUMN IF NOT EXISTS model TEXT,
  ADD COLUMN IF NOT EXISTS input_tokens INTEGER,
  ADD COLUMN IF NOT EXISTS output_tokens INTEGER,
  ADD COLUMN IF NOT EXISTS reservation_id UUID;

CREATE INDEX IF NOT EXISTS ai_usage_analytics_created_at_idx
  ON public.ai_usage_analytics (created_at);

-- Atomic reservations prevent parallel requests from passing the monthly cap.
CREATE TABLE IF NOT EXISTS public.ai_budget_reservations (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  month_start DATE NOT NULL,
  reserved_cost_usd NUMERIC(12, 8) NOT NULL CHECK (reserved_cost_usd >= 0),
  actual_cost_usd NUMERIC(12, 8),
  status TEXT NOT NULL DEFAULT 'reserved'
    CHECK (status IN ('reserved', 'settled', 'released')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  settled_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS ai_budget_reservations_month_status_idx
  ON public.ai_budget_reservations (month_start, status);

ALTER TABLE public.ai_budget_reservations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ai_budget_reservations FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.ai_budget_reservations TO service_role;

CREATE OR REPLACE FUNCTION public.reserve_ai_budget(
  p_reservation_id UUID,
  p_user_id UUID,
  p_reserved_cost_usd NUMERIC,
  p_monthly_budget_usd NUMERIC
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_month_start DATE := date_trunc('month', timezone('UTC', now()))::date;
  v_used_cost NUMERIC := 0;
BEGIN
  IF p_reservation_id IS NULL
    OR p_reserved_cost_usd IS NULL
    OR p_reserved_cost_usd < 0
    OR p_monthly_budget_usd IS NULL
    OR p_monthly_budget_usd <= 0 THEN
    RETURN FALSE;
  END IF;

  PERFORM pg_advisory_xact_lock(
    hashtextextended('learn-with-archie-ai-budget:' || v_month_start::text, 0)
  );

  SELECT COALESCE(SUM(GREATEST(COALESCE(cost_usd, 0), 0)), 0)
    INTO v_used_cost
    FROM public.ai_usage_analytics
   WHERE created_at >= (v_month_start::timestamp AT TIME ZONE 'UTC')
     AND created_at < ((v_month_start + INTERVAL '1 month')::timestamp AT TIME ZONE 'UTC');

  SELECT v_used_cost + COALESCE(SUM(reserved_cost_usd), 0)
    INTO v_used_cost
    FROM public.ai_budget_reservations
   WHERE month_start = v_month_start
     AND status = 'reserved';

  IF v_used_cost + p_reserved_cost_usd > p_monthly_budget_usd THEN
    RETURN FALSE;
  END IF;

  INSERT INTO public.ai_budget_reservations (
    id, user_id, month_start, reserved_cost_usd, status
  ) VALUES (
    p_reservation_id, p_user_id, v_month_start, p_reserved_cost_usd, 'reserved'
  );

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION public.settle_ai_budget(
  p_reservation_id UUID,
  p_mode TEXT,
  p_topic_id TEXT,
  p_provider TEXT,
  p_model TEXT,
  p_input_tokens INTEGER,
  p_output_tokens INTEGER,
  p_cost_usd NUMERIC
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID;
  v_cost NUMERIC := GREATEST(COALESCE(p_cost_usd, 0), 0);
  v_input_tokens INTEGER := GREATEST(COALESCE(p_input_tokens, 0), 0);
  v_output_tokens INTEGER := GREATEST(COALESCE(p_output_tokens, 0), 0);
BEGIN
  UPDATE public.ai_budget_reservations
     SET status = 'settled', actual_cost_usd = v_cost, settled_at = NOW()
   WHERE id = p_reservation_id AND status = 'reserved'
   RETURNING user_id INTO v_user_id;

  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;

  INSERT INTO public.ai_usage_analytics (
    user_id, mode, topic_id, cache_hit, tokens_used, cost_usd,
    provider, model, input_tokens, output_tokens, reservation_id
  ) VALUES (
    v_user_id, COALESCE(p_mode, 'unknown'), p_topic_id, FALSE,
    v_input_tokens + v_output_tokens, v_cost,
    p_provider, p_model, v_input_tokens, v_output_tokens, p_reservation_id
  );

  RETURN TRUE;
END;
$$;

CREATE OR REPLACE FUNCTION public.release_ai_budget(p_reservation_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  UPDATE public.ai_budget_reservations
     SET status = 'released', actual_cost_usd = 0, settled_at = NOW()
   WHERE id = p_reservation_id AND status = 'reserved';

  RETURN FOUND;
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_ai_budget(UUID, UUID, NUMERIC, NUMERIC) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.settle_ai_budget(UUID, TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER, NUMERIC) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.release_ai_budget(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reserve_ai_budget(UUID, UUID, NUMERIC, NUMERIC) TO service_role;
GRANT EXECUTE ON FUNCTION public.settle_ai_budget(UUID, TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER, NUMERIC) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_ai_budget(UUID) TO service_role;

-- User tier assignments table
CREATE TABLE IF NOT EXISTS public.user_tiers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  tier TEXT NOT NULL CHECK (tier IN ('free', 'premium', 'education')),
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  assigned_by TEXT,
  valid_until TIMESTAMPTZ
);

-- Row Level Security Policies

-- Profiles: users can only read/update their own profile
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- Study sessions: users can only access their own sessions
ALTER TABLE public.study_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own study sessions"
  ON public.study_sessions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own study sessions"
  ON public.study_sessions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own study sessions"
  ON public.study_sessions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own study sessions"
  ON public.study_sessions FOR DELETE
  USING (auth.uid() = user_id);

-- Timer results: users can only access their own results
ALTER TABLE public.timer_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own timer results"
  ON public.timer_results FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own timer results"
  ON public.timer_results FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own timer results"
  ON public.timer_results FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own timer results"
  ON public.timer_results FOR DELETE
  USING (auth.uid() = user_id);

-- Topic attempts: users can only access their own attempts
ALTER TABLE public.topic_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own topic attempts"
  ON public.topic_attempts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own topic attempts"
  ON public.topic_attempts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own topic attempts"
  ON public.topic_attempts FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own topic attempts"
  ON public.topic_attempts FOR DELETE
  USING (auth.uid() = user_id);

-- Mastery states: users can only access their own states
ALTER TABLE public.mastery_states ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own mastery states"
  ON public.mastery_states FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own mastery states"
  ON public.mastery_states FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own mastery states"
  ON public.mastery_states FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own mastery states"
  ON public.mastery_states FOR DELETE
  USING (auth.uid() = user_id);

-- SM-2 cards: users can only access their own cards
ALTER TABLE public.sm2_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own sm2 cards"
  ON public.sm2_cards FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sm2 cards"
  ON public.sm2_cards FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sm2 cards"
  ON public.sm2_cards FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own sm2 cards"
  ON public.sm2_cards FOR DELETE
  USING (auth.uid() = user_id);

-- AI response cache: RLS policies
ALTER TABLE public.ai_response_cache ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read AI cache (shared cache)"
  ON public.ai_response_cache FOR SELECT
  USING (true);

CREATE POLICY "Service role can insert to AI cache"
  ON public.ai_response_cache FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Service role can update AI cache"
  ON public.ai_response_cache FOR UPDATE
  WITH CHECK (true);

CREATE POLICY "Service role can delete from AI cache"
  ON public.ai_response_cache FOR DELETE
  USING (true);

-- AI usage analytics: RLS policies
ALTER TABLE public.ai_usage_analytics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own analytics"
  ON public.ai_usage_analytics FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Service role can insert analytics"
  ON public.ai_usage_analytics FOR INSERT TO service_role
  WITH CHECK (true);

-- User tiers: RLS policies
ALTER TABLE public.user_tiers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own tier"
  ON public.user_tiers FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Service role can insert tiers"
  ON public.user_tiers FOR INSERT TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can update tiers"
  ON public.user_tiers FOR UPDATE TO service_role
  USING (true) WITH CHECK (true);

-- Trigger to update updated_at on profiles
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();
