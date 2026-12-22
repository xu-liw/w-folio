import React from 'react';
import { LinkItem } from '../types';
import { XMarkIcon, BegoniaIcon, GlobeIcon } from './Icons';

export type TabKey = 'home' | 'dining' | 'travel' | 'story' | 'about';

interface SidebarMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: TabKey) => void;
  socialLinks: LinkItem[];
}

const MENU_ITEMS: { key: TabKey; label: string }[] = [
{ key: 'home', label: 'home' },
{ key: 'works', label: 'works' },
{ key: 'dining', label: 'guide' },
{ key: 'travel', label: 'places' },
{ key: 'story', label: 'journal' },
{ key: 'about', label: 'about' },
];

const SidebarMenu: React.FC<SidebarMenuProps> = ({
  isOpen,
  onClose,
  onNavigate,
  socialLinks,
}) => {
  return (
    <>
      <div
        className={`fixed inset-0 bg-black/50 z-[90] transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={onClose}
      />

      <div
        className={`fixed inset-y-0 left-0 w-80 bg-white shadow-2xl z-[90] transform transition-transform duration-300 ease-in-out flex flex-col ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-6 flex justify-between items-center border-b border-stone-100">
          <h2 className="text-xl font-bold text-[#000053]">w. folio</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-stone-100 rounded-full transition-transform active:scale-95 cursor-pointer"
          >
            <XMarkIcon className="w-6 h-6 text-stone-500" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
            {MENU_ITEMS.map((item) => (
              <div
                key={item.key}
                onClick={() => onNavigate(item.key)}
                className="cursor-pointer group hover:bg-stone-50 rounded-xl p-2.5 -mx-2 transition-all active:scale-95 duration-200"
              >
                <h3 className="text-lg font-bold text-stone-800 flex items-center gap-3 group-hover:text-[#000053] transition-colors">
                  <BegoniaIcon className="w-5 h-5 text-[#000053] transition-colors group-hover:text-[#C5A059]" />
                  {item.label}
                </h3>
              </div>
            ))}

            <div>
              <h3 className="text-lg font-bold text-stone-800 mb-3 flex items-center gap-3">
                <BegoniaIcon className="w-5 h-5 text-[#000053]" />
                links
              </h3>
              <div className="space-y-3 pl-2">
                {socialLinks && socialLinks.length > 0 ? (
                  socialLinks.map((link) => (
                    <a
                      key={link.id}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-3 p-3 rounded-xl bg-stone-50 hover:bg-stone-100 transition-all group active:scale-95"
                    >
                      <div className="bg-white p-2 rounded-full shadow-sm text-[#000053] transition-all duration-200 group-hover:text-[#C5A059] group-hover:scale-110">
                        <GlobeIcon className="w-4 h-4" />
                      </div>
                      <span className="text-stone-700 font-medium group-hover:text-[#000053]">
                        {link.label}
                      </span>
                    </a>
                  ))
                ) : (
                  <p className="text-stone-400 text-sm italic">暫無連結</p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default SidebarMenu;
