import { useState, type FormEvent, type ReactElement } from 'react';
import { signInWithEmail, signUpWithEmail } from '../lib/supabase';

interface SignUpViewProps {
  onAuthenticated: () => void;
}

export function SignUpView({ onAuthenticated }: SignUpViewProps): ReactElement {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const result =
        mode === 'signup'
          ? await signUpWithEmail(
              email.trim(),
              password,
              displayName.trim() || email.split('@')[0] || 'Öğrenci'
            )
          : await signInWithEmail(email.trim(), password);

      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.user) {
        onAuthenticated();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Bir hata oluştu');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-view">
      <div className="auth-card">
        <div className="auth-logo">
          <svg viewBox="0 0 48 48" className="logo-icon">
            <circle cx="24" cy="24" r="22" fill="#00D8F6" />
            <text
              x="24"
              y="31"
              textAnchor="middle"
              fontSize="20"
              fontWeight="bold"
              fill="#070F1E"
              fontFamily="sans-serif"
            >
              📚
            </text>
          </svg>
          <h1>Learn with Archie</h1>
          <p className="auth-subtitle">YKS yolculuğunda yapay zekâ destekli rehberin</p>
        </div>

        <div
          className="auth-mode-tabs"
          role="tablist"
          style={{
            display: 'flex',
            gap: '8px',
            marginBottom: '16px',
            background: 'rgba(15, 23, 42, 0.5)',
            padding: '4px',
            borderRadius: '10px',
          }}
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signin'}
            onClick={() => {
              setMode('signin');
              setError(null);
            }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '8px',
              border: 'none',
              background: mode === 'signin' ? '#00D8F6' : 'transparent',
              color: mode === 'signin' ? '#070F1E' : '#94A3B8',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Giriş Yap
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            onClick={() => {
              setMode('signup');
              setError(null);
            }}
            style={{
              flex: 1,
              padding: '8px 12px',
              borderRadius: '8px',
              border: 'none',
              background: mode === 'signup' ? '#00D8F6' : 'transparent',
              color: mode === 'signup' ? '#070F1E' : '#94A3B8',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Kayıt Ol
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <div className="auth-field">
              <label htmlFor="displayName">Ad Soyad / Kullanıcı Adı</label>
              <input
                id="displayName"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Adın"
                required
              />
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="email">E-posta</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ornek@mail.com"
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="password">Şifre</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Şifren"
              minLength={6}
              required
            />
          </div>

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="auth-btn" disabled={isLoading}>
            {isLoading
              ? 'İşleniyor...'
              : mode === 'signup'
                ? 'Kayıt Ol ve Başla'
                : 'Giriş Yap'}
          </button>
        </form>
      </div>
    </div>
  );
}