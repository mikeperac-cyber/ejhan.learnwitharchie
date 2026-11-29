ALTER TABLE public.ai_usage_analytics
  ALTER COLUMN cost_usd TYPE NUMERIC(12, 8) USING cost_usd::NUMERIC(12, 8),
  ADD COLUMN IF NOT EXISTS provider TEXT,
  ADD COLUMN IF NOT EXISTS model TEXT,
  ADD COLUMN IF NOT EXISTS input_tokens INTEGER,
  ADD COLUMN IF NOT EXISTS output_tokens INTEGER,
  ADD COLUMN IF NOT EXISTS reservation_id UUID;

CREATE INDEX IF NOT EXISTS ai_usage_analytics_created_at_idx
  ON public.ai_usage_analytics (created_at);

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

-- Keep client cache writes as before; scope analytics and tier administration.
DROP POLICY IF EXISTS "Service role can insert analytics" ON public.ai_usage_analytics;
CREATE POLICY "Service role can insert analytics"
  ON public.ai_usage_analytics FOR INSERT TO service_role
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role can insert tiers" ON public.user_tiers;
CREATE POLICY "Service role can insert tiers"
  ON public.user_tiers FOR INSERT TO service_role
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role can update tiers" ON public.user_tiers;
CREATE POLICY "Service role can update tiers"
  ON public.user_tiers FOR UPDATE TO service_role
  USING (true) WITH CHECK (true);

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
