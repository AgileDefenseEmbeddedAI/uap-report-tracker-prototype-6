import React from 'react';
import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div style={{
      minHeight: '60vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '16px',
    }}>
      <div style={{ fontSize: '64px', fontWeight: 700, color: 'rgba(255,255,255,0.08)', lineHeight: 1 }}>404</div>
      <div style={{ fontSize: '20px', fontWeight: 500, color: 'rgba(255,255,255,0.5)' }}>Page Not Found</div>
      <Link to="/dashboard" className="btn btn--primary" style={{ marginTop: '8px' }}>
        Return to Dashboard
      </Link>
    </div>
  );
}
