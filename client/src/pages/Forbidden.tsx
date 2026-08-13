import React from 'react';
import { Link } from 'react-router-dom';

export function ForbiddenPage() {
  return (
    <div style={{
      minHeight: '60vh',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '16px',
    }}>
      <div style={{ fontSize: '64px', fontWeight: 700, color: 'rgba(210,60,58,0.15)', lineHeight: 1 }}>403</div>
      <div style={{ fontSize: '20px', fontWeight: 500, color: 'rgba(255,255,255,0.5)' }}>Access Denied</div>
      <div style={{ fontSize: '14px', color: 'rgba(255,255,255,0.3)', textAlign: 'center', maxWidth: '360px' }}>
        You do not have permission to access this resource. Contact your administrator if you believe this is an error.
      </div>
      <Link to="/dashboard" className="btn btn--primary" style={{ marginTop: '8px' }}>
        Return to Dashboard
      </Link>
    </div>
  );
}
