import React from 'react';
import { Bars3Icon, BegoniaIcon } from './Icons';

interface HeaderProps {
  onOpenMenu: () => void;
  onGoHome: () => void;
  title?: string;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMenu,
  onGoHome,
  title = 'w. folio',
}) => {
  return (
    <header className="fixed top-0 inset-x-0 z-50 h-14 bg-[#f8f8f6]/90 backdrop-blur-md border-b border-stone-200/70">
      <div className="h-full max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          className="p-2 -ml-2 text-[#000053] hover:opacity-70 transition-opacity focus:outline-none focus-visible:ring-1 focus-visible:ring-[#000053]/40"
        >
          <Bars3Icon className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={onGoHome}
          className="font-serif text-lg sm:text-xl font-medium tracking-tight text-[#000053] hover:opacity-75 transition-opacity focus:outline-none"
        >
          {title}
        </button>

        <button
          type="button"
          onClick={onGoHome}
          aria-label="Go home"
          className="p-2 -mr-2 text-[#000053] hover:opacity-70 transition-opacity focus:outline-none"
        >
          <BegoniaIcon className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
};

export default Header;
