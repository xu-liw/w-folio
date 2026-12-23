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
        className="absolute inset-0 backdrop-blur-[3px]"
        style={{ backgroundColor: 'rgba(0, 0, 24, 0.35)' }}
        onClick={onClose}
      />

      <aside
        className={`relative z-10 h-full w-72 max-w-[82vw] border-r flex flex-col justify-between px-7 py-8 transition-transform duration-300 ease-out ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        style={{
          backgroundColor: 'var(--wf-bg)',
          borderColor: 'var(--wf-border)',
          paddingTop: 'calc(2rem + env(safe-area-inset-top, 0px))',
        }}
      >
        <div>
          <div className="flex items-center justify-between mb-12">
            <span
              className="font-serif text-xl tracking-tight"
              style={{ color: 'var(--wf-text)' }}
            >
              w. folio
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close menu"
              className="text-xs tracking-[0.14em] uppercase hover:opacity-70 py-1 px-1 focus:outline-none"
              style={{ color: 'var(--wf-text-muted)' }}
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
                  className="w-full flex items-baseline gap-4 py-1.5 text-left transition-opacity hover:opacity-80 focus:outline-none"
                  style={{ color: active ? 'var(--wf-text)' : 'var(--wf-text-subtle)' }}
                >
                  <span
                    className="text-[11px] tracking-[0.16em]"
                    style={{ color: 'var(--wf-text-subtle)' }}
                  >
                    {item.num}
                  </span>
                  <span
                    className={`font-serif text-2xl leading-none ${
                      active ? 'underline underline-offset-8' : ''
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div
          className="border-t pt-6"
          style={{ borderColor: 'var(--wf-border)' }}
        >
          <p
            className="text-[10px] tracking-[0.2em] uppercase mb-3"
            style={{ color: 'var(--wf-text-subtle)' }}
          >
            links
          </p>
          <div className="space-y-2">
            {FIXED_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between text-xs tracking-[0.06em] hover:opacity-70 transition-opacity py-1"
                style={{ color: 'var(--wf-text-muted)' }}
              >
                <span>{link.label}</span>
                <span style={{ color: 'var(--wf-text-subtle)' }}>↗</span>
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
