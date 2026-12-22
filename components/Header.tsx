import React from 'react';
import { Bars3Icon, BegoniaIcon } from './Icons';

interface HeaderProps {
  onOpenMenu: () => void;
  onGoHome: () => void;
  onIconClick: () => void;
}

const Header: React.FC<HeaderProps> = ({
  onOpenMenu,
  onGoHome,
  onIconClick,
}) => {
  return (
    <header
      className="text-white shadow-lg sticky top-0 z-30 transition-colors duration-300"
      style={{ backgroundColor: '#000053' }}
    >
      <div className="px-4 h-16 flex items-center justify-between">
        <button
          onClick={onOpenMenu}
          className="p-2 hover:bg-white/10 rounded-full transition-transform active:scale-90 duration-200"
          aria-label="Open menu"
        >
          <Bars3Icon className="w-6 h-6" />
        </button>

        <button
          onClick={onGoHome}
          className="flex flex-col items-center select-none transition-transform active:scale-95 duration-200"
        >
          <h1 className="text-xl md:text-2xl font-bold font-serif tracking-wide leading-none text-white">
            w. folio
          </h1>
        </button>

        <button
          onClick={onIconClick}
          className="p-2 hover:scale-110 active:scale-90 transition-transform duration-200"
          aria-label="Brand action"
        >
          <BegoniaIcon className="w-6 h-6 text-white" />
        </button>
      </div>
    </header>
  );
};

export default Header;
