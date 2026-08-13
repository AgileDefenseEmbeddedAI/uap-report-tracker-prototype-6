import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { login, setDemoUsername, IS_DEMO } from '../api/client';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { user } = useAuth();

  if (user) {
    navigate('/dashboard', { replace: true });
    return null;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      setDemoUsername(username);
      navigate('/mfa', { state: { username } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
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
      {/* Logo / header */}
      <div style={{ marginBottom: '48px', textAlign: 'center' }}>
        <svg width="160" height="68" viewBox="0 0 116 49" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block', margin: '0 auto 24px' }}>
          <path d="M0.871207 34.1635H19.8615C20.4511 34.1635 20.8696 33.5741 20.6906 32.9983L18.4033 25.6206C18.2875 25.2502 17.9533 24.9988 17.5742 24.9988H3.16636C2.78734 24.9988 2.45307 25.2502 2.33726 25.6206L0.0421087 32.9983C-0.136871 33.5741 0.281626 34.1635 0.871207 34.1635Z" fill="#D23C3A"/>
          <path d="M5.09304 20.5922H15.5949C16.1845 20.5922 16.603 20.0028 16.424 19.427L14.1368 12.0493C14.021 11.6789 13.6867 11.4275 13.3077 11.4275H7.38819C7.00918 11.4275 6.6749 11.6789 6.55909 12.0493L4.26394 19.427C4.08496 20.0028 4.50346 20.5922 5.09304 20.5922Z" fill="#D23C3A"/>
          <path d="M60.9426 8.55103H66.0199C66.5015 8.55103 66.8911 8.95114 66.8911 9.44587V33.3687C66.8911 33.8634 66.5015 34.2635 66.0199 34.2635H60.9426C60.461 34.2635 60.0714 33.8634 60.0714 33.3687V9.44587C60.0714 8.95114 60.461 8.55103 60.9426 8.55103Z" fill="white"/>
          <path d="M60.9426 0H66.0199C66.5015 0 66.8911 0.40011 66.8911 0.894841V5.1771C66.8911 5.67183 66.5015 6.07194 66.0199 6.07194H60.9426C60.461 6.07194 60.0714 5.67183 60.0714 5.1771V0.894841C60.0714 0.40011 60.461 0 60.9426 0Z" fill="white"/>
          <path d="M71.0497 0H76.127C76.6086 0 76.9982 0.40011 76.9982 0.894841V33.3687C76.9982 33.8634 76.6086 34.2635 76.127 34.2635H71.0497C70.5681 34.2635 70.1785 33.8634 70.1785 33.3687V0.894841C70.1785 0.40011 70.5681 0 71.0497 0Z" fill="white"/>
          <path d="M40.4468 8.55103C36.6803 8.55103 33.6298 11.687 33.6298 15.553V27.1589C33.6298 31.0275 36.6829 34.1608 40.4468 34.1608H49.8116V37.0373C49.8116 37.6347 49.3379 38.1213 48.7562 38.1213H37.2567C36.7751 38.1213 36.3855 38.5215 36.3855 39.0162V44.2311C36.3855 44.7259 36.7751 45.126 37.2567 45.126H50.825C54.0308 45.126 56.6287 42.4577 56.6287 39.1649V9.44587C56.6287 8.95114 56.2391 8.55103 55.7575 8.55103H40.4468ZM41.318 15.3745H49.8116V27.34H41.318C40.8363 27.34 40.4468 26.9399 40.4468 26.4452V16.2694C40.4468 15.7746 40.8363 15.3745 41.318 15.3745Z" fill="white"/>
          <path d="M87.4764 8.55104C83.7099 8.55104 80.6594 11.687 80.6594 15.553V27.1589C80.6594 31.0275 83.7125 34.1608 87.4764 34.1608H101.616C102.097 34.1608 102.487 33.7607 102.487 33.266V28.2321C102.487 27.7374 102.097 27.3373 101.616 27.3373H88.3476C87.8659 27.3373 87.4764 26.9372 87.4764 26.4425V24.5122H102.787C103.269 24.5122 103.658 24.1121 103.658 23.6174V15.5503C103.658 11.6816 100.605 8.54834 96.8412 8.54834H87.4764V8.55104ZM96.8412 18.9431H87.4764V15.9125C87.4764 15.4178 87.8659 15.0177 88.3476 15.0177H95.97C96.4517 15.0177 96.8412 15.4178 96.8412 15.9125V18.9431Z" fill="white"/>
          <path d="M22.3988 0.621793C22.283 0.251421 21.9487 0 21.5697 0H10.9441C10.5651 0 10.2308 0.251421 10.115 0.621793L8.48837 5.85297C8.30939 6.4288 8.72788 7.01815 9.31747 7.01815H16.145C16.524 7.01815 16.8583 7.26957 16.9741 7.63995L25.0072 33.539C25.123 33.9094 25.4572 34.1608 25.8363 34.1608H31.6399C32.2295 34.1608 32.648 33.5714 32.469 32.9956L22.3988 0.621793Z" fill="white"/>
        </svg>
        <div style={{ fontSize: '13px', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.4)' }}>
          UAP Report Tracking System
        </div>
      </div>

      {IS_DEMO && (
        <div style={{
          background: 'rgba(210,60,58,0.12)',
          border: '1px solid rgba(210,60,58,0.25)',
          padding: '12px 20px',
          marginBottom: '24px',
          width: '100%',
          maxWidth: '400px',
          fontSize: '13px',
          color: 'rgba(255,255,255,0.65)',
        }}>
          <strong style={{ color: '#ff7875' }}>Demo Mode</strong> — Use credentials below.
          Next step will auto-fill the MFA code.
          <div style={{ marginTop: '8px', fontFamily: 'monospace', fontSize: '12px', lineHeight: '1.8' }}>
            admin / Admin123!<br />
            reviewer / Review123!<br />
            submitter / Submit123!
          </div>
        </div>
      )}

      <div className="card" style={{ width: '100%', maxWidth: '400px', padding: '32px' }}>
        <h1 style={{ fontSize: '22px', fontWeight: 700, marginBottom: '28px', color: '#fff' }}>
          Sign In
        </h1>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="username">Username</label>
            <input
              id="username"
              type="text"
              className="form-input"
              value={username}
              onChange={e => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              className="form-input"
              value={password}
              onChange={e => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <div style={{ background: 'rgba(210,60,58,0.15)', border: '1px solid rgba(210,60,58,0.3)', padding: '10px 14px', marginBottom: '16px', fontSize: '13px', color: '#ff7875' }}>
              {error}
            </div>
          )}

          <button type="submit" className="btn btn--primary" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
            {loading ? <span className="spinner" /> : 'Continue'}
          </button>
        </form>

        <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '1px solid rgba(255,255,255,0.08)', fontSize: '12px', color: 'rgba(255,255,255,0.35)', textAlign: 'center' }}>
          {/* Production: CAC/PIV authentication required for classified access. */}
          Protected system — authorized users only.
        </div>
      </div>
    </div>
  );
}
