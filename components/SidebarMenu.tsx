import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';

type TabKey = 'home' | 'works' | 'guide' | 'about';

interface SidebarMenuProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: TabKey;
  onNavigate: (tab: TabKey) => void;
}

const MENU_ITEMS: Array<{ key: TabKey; num: string; label: string }> = [
  { key: 'home', num: '00', label: 'home' },
  { key: 'works', num: '01', label: 'works' },
  { key: 'guide', num: '02', label: 'guide' },
  { key: 'about', num: '03', label: 'about' },
];

const FIXED_LINKS = [
  { label: 'YouTube', url: 'https://www.youtube.com/@liwei180' },
  { label: 'Instagram', url: 'https://www.instagram.com/xu_liw/' },
  { label: 'Google Maps', url: 'https://maps.app.goo.gl/RrxFB5mu65kwqmY68' },
];

export const SidebarMenu: React.FC<SidebarMenuProps> = ({
  isOpen,
  onClose,
  activeTab,
  onNavigate,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const node = (
    <div
      className={`fixed inset-0 z-[80] transition-opacity duration-200 ${
        isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
      }`}
      aria-hidden={!isOpen}
    >
      <div
        className="absolute inset-0 bg-[#000053]/25 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <aside
        className={`relative z-10 h-full w-72 max-w-[82vw] bg-[#f8f8f6] border-r border-stone-200/80 flex flex-col justify-between px-7 py-8 transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          <div className="flex items-center justify-between mb-12">
            <span className="font-serif text-xl text-[#000053] tracking-tight">
              w. folio
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="text-xs tracking-[0.14em] uppercase text-stone-500 hover:text-[#000053] py-1 px-1 focus:outline-none"
            >
              close ×
            </button>
          </div>

          <nav className="space-y-4">
            {MENU_ITEMS.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    onNavigate(item.key);
                    onClose();
                  }}
                  className={`w-full flex items-baseline gap-4 py-1.5 text-left transition-colors focus:outline-none ${
                    active
                      ? 'text-[#000053]'
                      : 'text-stone-400 hover:text-[#000053]'
                  }`}
                >
                  <span className="text-[11px] tracking-[0.16em] text-stone-400">
                    {item.num}
                  </span>
                  <span
                    className={`font-serif text-2xl leading-none ${
                      active ? 'underline underline-offset-8 decoration-[#000053]' : ''
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="border-t border-stone-200/80 pt-6">
          <p className="text-[10px] tracking-[0.2em] uppercase text-stone-400 mb-3">
            links
          </p>
          <div className="space-y-2">
            {FIXED_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between text-xs tracking-[0.06em] text-stone-600 hover:text-[#000053] transition-colors py-1"
              >
                <span>{link.label}</span>
                <span className="text-stone-400">↗</span>
              </a>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );

  return createPortal(node, document.body);
};

export default SidebarMenu;
