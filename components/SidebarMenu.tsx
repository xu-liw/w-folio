import React from 'react';
import { LinkItem } from '../types';
import { XMarkIcon } from './Icons';

interface SidebarMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: 'home' | 'works' | 'guide' | 'about') => void;
  socialLinks?: LinkItem[];
}

const MENU_ITEMS: { key: 'home' | 'works' | 'guide' | 'about'; num: string; label: string }[] = [
  { key: 'home', num: '00', label: 'home' },
  { key: 'works', num: '01', label: 'works' },
  { key: 'guide', num: '02', label: 'guide' },
  { key: 'about', num: '03', label: 'about' },
];

const FIXED_LINKS = [
  { title: 'YouTube', url: 'https://www.youtube.com/@liwei180' },
  { title: 'Instagram', url: 'https://www.instagram.com/xu_liw/' },
  { title: 'Google Maps', url: 'https://maps.app.goo.gl/RrxFB5mu65kwqmY68' },
];

const SidebarMenu: React.FC<SidebarMenuProps> = ({
  isOpen,
  onClose,
  onNavigate,
}) => {
  return (
    <div
      className={`fixed inset-0 z-[70] transition-opacity duration-300 ${
        isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
    >
      <div
        className="absolute inset-0 bg-[#000053]/25 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <aside
        className={`relative z-10 h-full w-72 max-w-[82vw] bg-[#f8f8f6] border-r border-stone-200 flex flex-col justify-between p-6 md:p-8 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between pb-6 border-b border-stone-200">
            <span className="font-serif text-lg font-bold text-[#000053]">w. folio</span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="p-1 text-stone-500 hover:text-[#000053] transition-colors cursor-pointer focus:outline-none"
            >
              <XMarkIcon className="w-5 h-5" />
            </button>
          </div>

          <nav className="mt-8 space-y-1">
            {MENU_ITEMS.map(item => (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate(item.key)}
                className="w-full py-3 flex items-baseline gap-4 text-left group cursor-pointer focus:outline-none"
              >
                <span className="font-sans text-[11px] tracking-[0.16em] text-stone-400">
                  {item.num}
                </span>
                <span className="font-serif text-2xl font-bold text-[#000053] group-hover:text-[#C5A059] transition-colors">
                  {item.label}
                </span>
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-6 border-t border-stone-200 pb-[env(safe-area-inset-bottom)]">
          <p className="font-sans text-[10px] uppercase tracking-[0.2em] text-stone-400 mb-3">
            links
          </p>
          <div className="flex flex-col gap-2">
            {FIXED_LINKS.map(link => (
              <a
                key={link.title}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-sans text-xs text-stone-600 hover:text-[#000053] transition-colors"
              >
                {link.title} ↗
              </a>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
};

export default SidebarMenu;
