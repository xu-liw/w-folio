import React from 'react';

type TabKey = 'home' | 'works' | 'guide' | 'about';

interface AboutPageProps {
  appSettings: any;
  getAssetUrl: (path: string) => string;
  renderContentBlocks: (blocks: any[]) => React.ReactNode;
  onNavigate: (tab: TabKey) => void;
  footer?: React.ReactNode;
}

const NAV_ITEMS: Array<{ key: TabKey; label: string }> = [
  { key: 'home', label: 'home' },
  { key: 'works', label: 'works' },
  { key: 'guide', label: 'guide' },
  { key: 'about', label: 'about' },
];

const isPlaceholderImage = (src?: string): boolean => {
  if (!src) return true;
  const lower = src.toLowerCase();
  return (
    lower.includes('coming-soon') ||
    lower.includes('coming_soon') ||
    lower.includes('comingsoon') ||
    lower.includes('placeholder')
  );
};

export const AboutPage: React.FC<AboutPageProps> = ({
  appSettings,
  getAssetUrl,
  renderContentBlocks,
  onNavigate,
  footer,
}) => {
  const coverRaw = appSettings?.aboutCover || appSettings?.aboutHeroImage || '';
  const coverSrc = coverRaw ? getAssetUrl(coverRaw) : '';
  const hasRealCover = !isPlaceholderImage(coverSrc);
  const updatedDate = appSettings?.aboutUpdatedAt || '2026/12/22';

  return (
    <div className="min-h-[calc(100dvh-3.5rem)] bg-[#f8f8f6] flex flex-col">
      <div className="relative w-full h-44 sm:h-60 overflow-hidden bg-gradient-to-br from-[#000053] via-[#06064a] to-[#0f103f] select-none">
        {hasRealCover && (
          <>
            <img
              src={coverSrc}
              alt="about"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              className="w-full h-full object-cover select-none"
            />
            <div className="absolute inset-0 bg-[#000053]/45" />
          </>
        )}
        <div className="absolute inset-0 max-w-3xl mx-auto px-5 sm:px-8 flex flex-col justify-end pb-7">
          <h1 className="font-serif text-3xl sm:text-4xl text-white tracking-tight">
            about
          </h1>
          <p className="text-xs tracking-[0.18em] text-white/75 mt-1">
            w. folio
          </p>
        </div>
      </div>

      <div className="max-w-3xl w-full mx-auto px-5 sm:px-8 pt-8 sm:pt-12 pb-16 flex-1">
        <div className="flex items-baseline justify-between gap-4 border-b border-stone-200/80 pb-4 mb-8 flex-nowrap">
          <span className="font-serif text-base sm:text-lg tracking-[0.08em] text-[#000053] whitespace-nowrap">
            LIWEI HSU
          </span>
          <span className="text-xs tracking-[0.1em] text-stone-400 whitespace-nowrap shrink-0">
            {updatedDate}
          </span>
        </div>

        <div className="font-serif text-[15px] sm:text-base leading-[1.95] text-stone-700 space-y-5">
          {appSettings?.aboutContent ? (
            Array.isArray(appSettings.aboutContent) ? (
              renderContentBlocks(appSettings.aboutContent)
            ) : (
              <p className="whitespace-pre-line">{String(appSettings.aboutContent)}</p>
            )
          ) : (
            <p>
              這裡是 w. folio，用來放我平常做的作品，和一些想留下來的生活紀錄。
            </p>
          )}
        </div>

        <div className="mt-14 pt-10 border-t border-stone-200/80 flex flex-col items-center gap-6">
          <p className="font-serif text-lg text-[#000053]">w. folio</p>

          <nav
            aria-label="Footer navigation"
            className="w-full max-w-sm grid grid-cols-4 gap-2 text-center"
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate(item.key)}
                className={`text-xs tracking-[0.14em] uppercase py-1 transition-colors focus:outline-none ${
                  item.key === 'about'
                    ? 'text-[#000053] underline underline-offset-8 decoration-[#000053]'
                    : 'text-stone-400 hover:text-[#000053]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <a
            href="https://maps.app.goo.gl/RrxFB5mu65kwqmY68"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs tracking-[0.14em] uppercase text-[#000053] border-b border-[#000053]/40 hover:border-[#000053] pb-0.5 transition-colors"
          >
            Google Maps ↗
          </a>
        </div>
      </div>

      {footer}
    </div>
  );
};

export default AboutPage;
