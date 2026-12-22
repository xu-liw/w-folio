import React from 'react';

const MaintenanceView: React.FC = () => {
  return (
    <div
      className="fixed inset-0 flex items-center justify-center overflow-hidden select-none"
      style={{
        backgroundColor: '#000046',
        backgroundImage:
          'radial-gradient(circle at 50% 48%, rgba(28, 38, 128, 0.36) 0%, rgba(0, 0, 56, 0) 62%)',
      }}
    >
      <div className="bg-noise" aria-hidden="true" />

      <style>{`
        @keyframes liweiSlowSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>

      <main className="relative z-10 flex flex-col items-center text-center px-6">
        <svg
          className="mb-8"
          style={{
            width: 28,
            height: 28,
            fill: 'rgba(255, 255, 255, 0.94)',
            animation: 'liweiSlowSpin 38s linear infinite',
          }}
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="2.5" />
          <path d="M12 2C9.5 2 7.5 4 7.5 6.5C7.5 8.5 8.8 10.2 10.5 10.8C10.9 10.9 11.5 11 12 11C12.5 11 13.1 10.9 13.5 10.8C15.2 10.2 16.5 8.5 16.5 6.5C16.5 4 14.5 2 12 2Z" />
          <path d="M12 22C14.5 22 16.5 20 16.5 17.5C16.5 15.5 15.2 13.8 13.5 13.2C13.1 13.1 12.5 13 12 13C11.5 13 10.9 13.1 10.5 13.2C8.8 13.8 7.5 15.5 7.5 17.5C7.5 20 9.5 22 12 22Z" />
          <path d="M2 12C2 14.5 4 16.5 6.5 16.5C8.5 16.5 10.2 15.2 10.8 13.5C10.9 13.1 11 12.5 11 12C11 11.5 10.9 10.9 10.8 10.5C10.2 8.8 8.5 7.5 6.5 7.5C4 7.5 2 9.5 2 12Z" />
          <path d="M22 12C22 9.5 20 7.5 17.5 7.5C15.5 7.5 13.8 8.8 13.2 10.5C13.1 10.9 13 11.5 13 12C13 12.5 13.1 13.1 13.2 13.5C13.8 15.2 15.5 16.5 17.5 16.5C20 16.5 22 14.5 22 12Z" />
        </svg>

        <p
          style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: '11px',
            fontWeight: 400,
            letterSpacing: '0.4em',
            textIndent: '0.4em',
            color: 'rgba(248, 248, 246, 0.6)',
            marginBottom: '14px',
          }}
        >
          LIWEI GUIDE
        </p>

        <h1
          style={{
            fontFamily: "'Noto Serif TC', serif",
            fontSize: 'clamp(1.3rem, 3vw, 1.7rem)',
            fontWeight: 300,
            letterSpacing: '0.36em',
            textIndent: '0.36em',
            color: 'rgba(255, 255, 255, 0.95)',
          }}
        >
          調整中
        </h1>
      </main>
    </div>
  );
};

export default MaintenanceView;
