import React, { useState } from 'react';

type TabKey = 'home' | 'works' | 'guide' | 'about';

interface AboutPageProps {
  appSettings: any;
  getAssetUrl: (path: string) => string;
  renderContentBlocks: (blocks: any[]) => React.ReactNode;
  onNavigate: (tab: TabKey) => void;
  footer?: React.ReactNode;
}

interface TimelineEntry {
  zh: string;
  en: string;
}

interface TimelineGroup {
  year: string;
  entries: TimelineEntry[];
}

const NAV_ITEMS: Array<{ key: TabKey; label: string }> = [
  { key: 'home', label: 'home' },
  { key: 'works', label: 'works' },
  { key: 'guide', label: 'guide' },
  { key: 'about', label: 'about' },
];

const AWARDS: TimelineGroup[] = [
  {
    year: '2026',
    entries: [
      {
        zh: '臺師大實習故事競賽 圖文組 第一名《媽媽，成為母親的路上》',
        en: '1st Place, Image/Text Category — NTNU Internship Story Competition',
      },
    ],
  },
  {
    year: '2025',
    entries: [
      {
        zh: '臺師大程式設計通識課程專題競賽 佳作《師大尋奇——什麼都找，什麼都不奇怪》',
        en: 'Honorable Mention — NTNU General Programming Course Project Competition',
      },
    ],
  },
];

const EXHIBITIONS: TimelineGroup[] = [
  {
    year: '2026',
    entries: [
      {
        zh: '山線未眠 167｜1998 勝興・回憶舊山線線上策展',
        en: 'Shengxing 167: 1998 Old Mountain Line (Online Exhibition)',
      },
    ],
  },
  {
    year: '2025',
    entries: [
      {
        zh: '詩意・詩境—文學跨界 × 數位轉譯（臺灣文學糧倉）',
        en: 'Poetics & Poetic Realms — Literary Crossovers × Digital Translation, Taiwan Literature Hub',
      },
    ],
  },
];

const EXPERIENCE: TimelineGroup[] = [
  {
    year: '2026',
    entries: [
      {
        zh: '國立臺灣師範大學 健康促進與衛生教育學系 健康週｜廣宣股 股長',
        en: 'Publicity Lead — Health Week, Dept. of Health Promotion & Health Education, NTNU',
      },
      {
        zh: '國立臺灣師範大學 蘭陽同鄉校友會 蘭陽週｜美宣股 股長',
        en: 'Visual Design Lead — Lanyang Week, NTNU Kavalan Club',
      },
      {
        zh: '國立臺灣師範大學 蘭陽同鄉校友會 返鄉服務隊｜美宣股',
        en: 'Visual Design Team — Return-to-Hometown Service Team, NTNU Kavalan Club',
      },
    ],
  },
  {
    year: '2025',
    entries: [
      {
        zh: '國立臺灣師範大學 健康促進與衛生教育學系 健康週｜廣宣股 股長',
        en: 'Publicity Lead — Health Week, Dept. of Health Promotion & Health Education, NTNU',
      },
      {
        zh: '國立臺灣師範大學 蘭陽同鄉校友會 蘭陽週｜美宣股 股長',
        en: 'Visual Design Lead — Lanyang Week, NTNU Kavalan Club',
      },
    ],
  },
  {
    year: '2024',
    entries: [
      {
        zh: '國立臺灣師範大學 蘭陽同鄉校友會 蘭陽週｜美宣股',
        en: 'Visual Design Team — Lanyang Week, NTNU Kavalan Club',
      },
    ],
  },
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

const TimelineSection: React.FC<{ title: string; groups: TimelineGroup[] }> = ({
  title,
  groups,
}) => (
  <section className="mt-12">
    <div
      className="flex items-baseline justify-between gap-4 border-b pb-4 mb-6 flex-nowrap"
      style={{ borderColor: 'var(--wf-border)' }}
    >
      <span
        className="font-serif text-base sm:text-lg tracking-[0.08em] whitespace-nowrap uppercase"
        style={{ color: 'var(--wf-text)' }}
      >
        {title}
      </span>
    </div>

    <div className="space-y-6">
      {groups.map((group) => (
        <div key={`${title}-${group.year}`} className="space-y-3">
          <p
            className="text-xs tracking-[0.14em]"
            style={{ color: 'var(--wf-text-subtle)' }}
          >
            {group.year}
          </p>
          <div className="space-y-3.5">
            {group.entries.map((entry, idx) => (
              <div key={`${title}-${group.year}-${idx}`} className="space-y-0.5">
                <p
                  className="font-serif text-[15px] sm:text-base leading-snug"
                  style={{ color: 'var(--wf-text)' }}
                >
                  {entry.zh}
                </p>
                <p
                  className="text-xs sm:text-[13px] leading-relaxed"
                  style={{ color: 'var(--wf-text-subtle)' }}
                >
                  {entry.en}
                </p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  </section>
);

export const AboutPage: React.FC<AboutPageProps> = ({
  appSettings,
  getAssetUrl,
  renderContentBlocks,
  onNavigate,
  footer,
}) => {
  const [coverLoaded, setCoverLoaded] = useState(false);
  const coverRaw =
    appSettings?.aboutCover || appSettings?.aboutCoverImageUrl || appSettings?.aboutHeroImage || '';
  const coverSrc = coverRaw ? getAssetUrl(coverRaw) : '';
  const hasRealCover = !isPlaceholderImage(coverSrc);
  const updatedDate = appSettings?.aboutUpdatedAt || '2026/12/22';

  return (
    <div
      className="min-h-[calc(100dvh-3.5rem)] flex flex-col transition-colors duration-300"
      style={{ backgroundColor: 'var(--wf-bg)' }}
    >
      <div className="relative w-full h-44 sm:h-60 overflow-hidden bg-gradient-to-br from-[#000053] via-[#06064a] to-[#0f103f] select-none">
        {hasRealCover && (
          <img
            src={coverSrc}
            alt="about"
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            onLoad={() => setCoverLoaded(true)}
            className={`w-full h-full object-cover select-none transition-opacity duration-500 ${
              coverLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        )}
        <div className="absolute inset-0 max-w-3xl mx-auto px-5 sm:px-8 flex flex-col justify-end pb-7 drop-shadow-[0_1px_8px_rgba(0,0,0,0.45)]">
          <h1 className="font-serif text-3xl sm:text-4xl text-white tracking-tight">
            about
          </h1>
          <p className="text-xs tracking-[0.18em] text-white/90 mt-1">
            w. folio
          </p>
        </div>
      </div>

      <div className="max-w-3xl w-full mx-auto px-5 sm:px-8 pt-10 sm:pt-12 pb-16 flex-1">
        <div
          className="flex items-baseline justify-between gap-4 border-b pb-4 mb-8 flex-nowrap"
          style={{ borderColor: 'var(--wf-border)' }}
        >
          <span
            className="font-serif text-base sm:text-lg tracking-[0.08em] whitespace-nowrap"
            style={{ color: 'var(--wf-text)' }}
          >
            LIWEI HSU
          </span>
          <span
            className="text-xs tracking-[0.1em] whitespace-nowrap shrink-0"
            style={{ color: 'var(--wf-text-subtle)' }}
          >
            {updatedDate}
          </span>
        </div>

        <div
          className="font-serif text-[15px] sm:text-base leading-[1.95] space-y-5"
          style={{ color: 'var(--wf-text-body)' }}
        >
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

        <TimelineSection title="AWARDS" groups={AWARDS} />
        <TimelineSection title="EXHIBITIONS" groups={EXHIBITIONS} />
        <TimelineSection title="EXPERIENCE" groups={EXPERIENCE} />

        <div
          className="mt-14 pt-10 border-t flex flex-col items-center gap-6"
          style={{ borderColor: 'var(--wf-border)' }}
        >
          <p className="font-serif text-lg" style={{ color: 'var(--wf-text)' }}>
            w. folio
          </p>

          <nav
            aria-label="Footer navigation"
            className="w-full max-w-sm grid grid-cols-4 gap-2 text-center"
          >
            {NAV_ITEMS.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onNavigate(item.key)}
                className={`text-xs tracking-[0.14em] uppercase py-1 transition-opacity hover:opacity-80 focus:outline-none ${
                  item.key === 'about' ? 'underline underline-offset-8' : ''
                }`}
                style={{
                  color: item.key === 'about' ? 'var(--wf-text)' : 'var(--wf-text-subtle)',
                }}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center justify-center gap-7 pt-1">
            <a
              href="https://www.youtube.com/@liwei180"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="YouTube"
              className="hover:opacity-65 transition-opacity"
              style={{ color: 'var(--wf-text)' }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-5 h-5"
              >
                <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814ZM9.545 15.568V8.432L15.818 12l-6.273 3.568Z" />
              </svg>
            </a>

            <a
              href="https://www.instagram.com/xu_liw/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Instagram"
              className="hover:opacity-65 transition-opacity"
              style={{ color: 'var(--wf-text)' }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="w-[18px] h-[18px]"
              >
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069Zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073Zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324ZM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8Zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881Z" />
              </svg>
            </a>

            <a
              href="https://maps.app.goo.gl/RrxFB5mu65kwqmY68"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Google Maps"
              className="hover:opacity-65 transition-opacity"
              style={{ color: 'var(--wf-text)' }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.7}
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z"
                />
              </svg>
            </a>

            <a
              href="mailto:willy2005109@gmail.com"
              aria-label="Email"
              className="hover:opacity-65 transition-opacity"
              style={{ color: 'var(--wf-text)' }}
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.7}
                stroke="currentColor"
                className="w-5 h-5"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21.75 6.75v10.5a2.25 2.25 0 0 1-2.25 2.25h-15a2.25 2.25 0 0 1-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0 0 19.5 4.5h-15a2.25 2.25 0 0 0-2.25 2.25m19.5 0v.243a2.25 2.25 0 0 1-1.07 1.916l-7.5 4.615a2.25 2.25 0 0 1-2.36 0L3.32 8.91a2.25 2.25 0 0 1-1.07-1.916V6.75"
                />
              </svg>
            </a>
          </div>
        </div>
      </div>

      {footer}
    </div>
  );
};

export default AboutPage;
