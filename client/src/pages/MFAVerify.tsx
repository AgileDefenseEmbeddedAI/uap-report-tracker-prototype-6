import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { verifyMfa, getTotpDemo, IS_DEMO } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function MFAVerifyPage() {
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoCode, setDemoCode] = useState<{ token: string; remaining: number } | null>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { setUser } = useAuth();
  const username = (location.state as { username?: string })?.username ?? '';

  useEffect(() => {
    // Auto-fetch current TOTP for demo purposes
    getTotpDemo().then(d => {
      setDemoCode(d);
      setToken(d.token);
    }).catch(() => null);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { user } = await verifyMfa(token);
      setUser(user);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-navy-deepest)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px',
    }}>
      <div className="card" style={{ width: '100%', maxWidth: '400px', padding: '32px' }}>
        <div style={{ marginBottom: '24px' }}>
          <div style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)', marginBottom: '8px' }}>
            Step 2 of 2
          </div>
          <h1 style={{ fontSize: '22px', fontWeight: 700, color: '#fff', margin: 0 }}>
            MFA Verification
          </h1>
          {username && (
            <div style={{ marginTop: '6px', fontSize: '14px', color: 'rgba(255,255,255,0.5)' }}>
              Signing in as <strong style={{ color: 'rgba(255,255,255,0.75)' }}>{username}</strong>
            </div>
          )}
        </div>

        {IS_DEMO && demoCode && (
          <div style={{
            background: 'rgba(67,134,195,0.12)',
            border: '1px solid rgba(67,134,195,0.25)',
            padding: '12px 16px',
            marginBottom: '20px',
            fontSize: '13px',
            color: 'rgba(255,255,255,0.65)',
          }}>
            <strong style={{ color: '#a9d8fb' }}>Demo</strong> — TOTP auto-filled.
            Expires in {demoCode.remaining}s.
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="token">
              6-Digit Authenticator Code
            </label>
            <input
              id="token"
              type="text"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              className="form-input"
              value={token}
              onChange={e => setToken(e.target.value.replace(/\D/g, ''))}
              autoFocus
              required
              style={{ fontSize: '24px', letterSpacing: '0.3em', textAlign: 'center', fontFamily: 'monospace' }}
            />
          </div>

          {error && (
            <div style={{ background: 'rgba(210,60,58,0.15)', border: '1px solid rgba(210,60,58,0.3)', padding: '10px 14px', marginBottom: '16px', fontSize: '13px', color: '#ff7875' }}>
              {error}
            </div>
          )}

          <button type="submit" className="btn btn--primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading || token.length !== 6}>
            {loading ? <span className="spinner" /> : 'Verify and Sign In'}
          </button>

          <button
            type="button"
            onClick={() => navigate('/login')}
            className="btn btn--ghost"
            style={{ width: '100%', justifyContent: 'center', marginTop: '10px' }}
          >
            Back
          </button>
        </form>

        <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid rgba(255,255,255,0.08)', fontSize: '12px', color: 'rgba(255,255,255,0.35)', textAlign: 'center' }}>
          {/* Production: integrate with TOTP-compatible authenticator apps or hardware tokens. */}
          Use your authenticator app to generate the code.
        </div>
      </div>
    </div>
  );
}
