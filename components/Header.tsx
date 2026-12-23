import React from 'react';
import { Bars3Icon, BegoniaIcon } from './Icons';

interface HeaderProps {
  onOpenMenu: () => void;
  onGoHome: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  title?: string;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMenu,
  onGoHome,
  theme,
  onToggleTheme,
  title = 'w. folio',
}) => {
  return (
    <header
      className="fixed top-0 inset-x-0 z-50 backdrop-blur-md border-b transition-colors duration-300"
      style={{
        backgroundColor: 'var(--wf-header-bg)',
        borderColor: 'var(--wf-border)',
        paddingTop: 'env(safe-area-inset-top, 0px)',
      }}
    >
      <div className="h-14 max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-3 items-center">
        <div className="flex items-center justify-start">
          <button
            type="button"
            onClick={onOpenMenu}
            aria-label="Open menu"
            className="p-2 -ml-2 hover:opacity-70 transition-opacity focus:outline-none"
            style={{ color: 'var(--wf-text)' }}
          >
            <Bars3Icon className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onGoHome}
            className="font-serif text-lg sm:text-xl font-medium tracking-tight hover:opacity-75 transition-opacity focus:outline-none whitespace-nowrap"
            style={{ color: 'var(--wf-text)' }}
          >
            {title}
          </button>
        </div>

        <div className="flex items-center justify-end gap-1">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 hover:opacity-70 transition-opacity focus:outline-none"
            style={{ color: 'var(--wf-text)' }}
          >
            {theme === 'dark' ? (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.6}
                stroke="currentColor"
                className="w-[18px] h-[18px]"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3v2.25m6.364.386-1.591 1.591M21 12h-2.25m-.386 6.364-1.591-1.591M12 18.75V21m-4.773-4.227-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 1 1-7.5 0 3.75 3.75 0 0 1 7.5 0Z"
                />
              </svg>
            ) : (
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.6}
                stroke="currentColor"
                className="w-[18px] h-[18px]"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21.752 15.002A9.72 9.72 0 0 1 18 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 0 0 3 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 0 0 9.002-5.998Z"
                />
              </svg>
            )}
          </button>

          <button
            type="button"
            onClick={onGoHome}
            aria-label="Go home"
            className="p-2 -mr-2 hover:opacity-70 transition-opacity focus:outline-none"
            style={{ color: 'var(--wf-text)' }}
          >
            <BegoniaIcon className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
