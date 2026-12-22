import React from 'react';
import { Bars3Icon, BegoniaIcon } from './Icons';

interface HeaderProps {
  onOpenMenu: () => void;
  onGoHome: () => void;
  onIconClick: () => void;
}

const Header: React.FC<HeaderProps> = ({ onOpenMenu, onGoHome, onIconClick }) => {
  return (
    <header className="sticky top-0 z-50 h-14 px-5 md:px-8 flex items-center justify-between bg-[#f8f8f6]/90 backdrop-blur-md border-b border-stone-200/70 shrink-0">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open menu"
        className="p-2 -ml-2 text-[#000053] hover:opacity-65 transition-opacity cursor-pointer focus:outline-none"
      >
        <Bars3Icon className="w-5 h-5" />
      </button>

      <button
        type="button"
        onClick={onGoHome}
        className="font-serif text-lg md:text-xl font-bold tracking-wide text-[#000053] hover:opacity-70 transition-opacity cursor-pointer focus:outline-none"
      >
        w. folio
      </button>

      <button
        type="button"
        onClick={onIconClick}
        aria-label="Icon"
        className="p-2 -mr-2 text-[#000053] hover:opacity-65 transition-opacity cursor-pointer focus:outline-none"
      >
        <BegoniaIcon className="w-5 h-5" />
      </button>
    </header>
  );
};

export default Header;
