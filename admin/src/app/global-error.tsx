'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: '#120813',
          color: '#F9F8F6',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          padding: '24px',
        }}
      >
        <div
          style={{
            maxWidth: '480px',
            width: '100%',
            borderRadius: '24px',
            border: '1px solid #442747',
            backgroundColor: '#1E1020',
            padding: '40px 32px',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              fontSize: '56px',
              fontWeight: 800,
              margin: '0 0 8px',
              color: '#F5BE3B',
            }}
          >
            500
          </p>
          <h1 style={{ fontSize: '22px', fontWeight: 700, margin: '0 0 12px' }}>
            Critical application recovery
          </h1>
          <p
            style={{
              fontSize: '14px',
              lineHeight: 1.6,
              color: '#DFD0DE',
              margin: '0 0 24px',
            }}
          >
            Mender encountered an unexpected root error. Refresh to restore your encrypted session.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              backgroundColor: '#2244FF',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '12px',
              padding: '10px 22px',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Restore Workspace
          </button>
          {error.digest ? (
            <p style={{ fontSize: '11px', color: '#B8A3B6', marginTop: '20px' }}>
              Ref: {error.digest}
            </p>
          ) : null}
        </div>
      </body>
    </html>
  );
}
