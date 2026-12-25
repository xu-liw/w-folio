import React, { useEffect, useRef, useState } from 'react';

type TabKey = 'home' | 'works' | 'guide' | 'about';

interface AboutPageProps {
  appSettings: any;
  getAssetUrl: (path: string) => string;
  renderContentBlocks: (blocks: any[]) => React.ReactNode;
  onNavigate: (tab: TabKey) => void;
  onOpenProject?: (projectId: string) => void;
  footer?: React.ReactNode;
}

interface TimelineItem {
  zh: string;
  en: string;
  projectId?: string;
}

interface TimelineGroup {
  year: string;
  items: TimelineItem[];
}

const NAV_ITEMS: Array<{ key: TabKey; label: string }> = [
  { key: 'home', label: 'home' },
  { key: 'works', label: 'works' },
  { key: 'guide', label: 'guide' },
  { key: 'about', label: 'about' },
];

const METADATA_INLINE = [
  'Taipei, Taiwan',
  'Design, Video & Notes',
  'Eating, Walking, Taking Photos',
];

const AWARDS: TimelineGroup[] = [
  {
    year: '2026',
    items: [
      {
        zh: '臺師大實習故事競賽 圖文組 第一名《媽媽，成為母親的路上》',
        en: '1st Place, Image/Text Category — NTNU Internship Story Competition',
        projectId: 'midwife',
      },
    ],
  },
  {
    year: '2025',
    items: [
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
    items: [
      {
        zh: '山線未眠 167｜1998 勝興・回憶舊山線線上策展',
        en: 'Shengxing 167: 1998 Old Mountain Line (Online Exhibition)',
        projectId: 'shengxing-167',
      },
    ],
  },
  {
    year: '2025',
    items: [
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
    items: [
      {
        zh: '健康促進與衛生教育學系 健康週｜廣宣股 股長',
        en: 'Publicity Lead — Health Week, Dept. of Health Promotion & Health Education, NTNU',
      },
      {
        zh: '蘭陽同鄉校友會 蘭陽週｜美宣股 股長',
        en: 'Visual Design Lead — Lanyang Week, NTNU Kavalan Club',
      },
      {
        zh: '蘭陽同鄉校友會 返鄉服務隊｜美宣股',
        en: 'Visual Design Team — Return-to-Hometown Service Team, NTNU Kavalan Club',
      },
    ],
  },
  {
    year: '2025',
    items: [
      {
        zh: '健康促進與衛生教育學系 健康週｜廣宣股 股長',
        en: 'Publicity Lead — Health Week, Dept. of Health Promotion & Health Education, NTNU',
      },
      {
        zh: '蘭陽同鄉校友會 蘭陽週｜美宣股 股長',
        en: 'Visual Design Lead — Lanyang Week, NTNU Kavalan Club',
      },
    ],
  },
  {
    year: '2024',
    items: [
      {
        zh: '蘭陽同鄉校友會 蘭陽週｜美宣股',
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

interface RevealSectionProps {
  title: string;
  groups: TimelineGroup[];
  onOpenProject?: (projectId: string) => void;
}

const RAIL_TOP = 11;
const RAIL_BOTTOM = 11;

const TimelineSection: React.FC<RevealSectionProps> = ({ title, groups, onOpenProject }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const progressLineRef = useRef<HTMLSpanElement>(null);
  const movingDotRef = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let rafId = 0;

    const updateRail = () => {
      rafId = 0;
      const rail = railRef.current;
      if (!rail) return;
      const rect = rail.getBoundingClientRect();
      const trackLength = Math.max(rect.height - RAIL_TOP - RAIL_BOTTOM, 1);
      const anchor = window.innerHeight * 0.6;
      const raw = (anchor - (rect.top + RAIL_TOP)) / trackLength;
      const progress = Math.max(0, Math.min(1, raw));

      if (progressLineRef.current) {
        progressLineRef.current.style.transform = `translateX(-50%) scaleY(${progress})`;
      }
      if (movingDotRef.current) {
        const y = RAIL_TOP + trackLength * progress;
        movingDotRef.current.style.transform = `translate3d(-50%, ${y}px, 0) translateY(-50%)`;
      }
    };

    const scheduleUpdate = () => {
      if (rafId) return;
      rafId = requestAnimationFrame(updateRail);
    };

    updateRail();
    document.addEventListener('scroll', scheduleUpdate, { passive: true, capture: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    return () => {
      document.removeEventListener('scroll', scheduleUpdate, true);
      window.removeEventListener('resize', scheduleUpdate);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  let itemCounter = 0;

  return (
    <section
      ref={sectionRef}
      className={`mt-14 sm:mt-16 wf-reveal-block ${visible ? 'is-visible' : ''}`}
    >
      <div className="pb-3 mb-7 relative">
        <h2
          className="font-serif text-sm sm:text-[15px] tracking-[0.14em] uppercase"
          style={{ color: 'var(--wf-text)' }}
        >
          {title}
        </h2>
        <span
          className="wf-hairline block absolute bottom-0 inset-x-0 h-px origin-left"
          style={{ backgroundColor: 'var(--wf-border)' }}
        />
      </div>

      <div ref={railRef} className="relative pl-7 space-y-8 sm:space-y-9">
        <span
          aria-hidden="true"
          className="absolute left-[4px] top-[11px] bottom-[11px] w-px pointer-events-none"
          style={{
            transform: 'translateX(-50%)',
            backgroundColor: 'var(--wf-border)',
          }}
        />
        <span
          ref={progressLineRef}
          aria-hidden="true"
          className="absolute left-[4px] top-[11px] w-px origin-top will-change-transform pointer-events-none"
          style={{
            height: 'calc(100% - 22px)',
            transform: 'translateX(-50%) scaleY(0)',
            backgroundColor: 'var(--wf-text)',
            opacity: 0.42,
          }}
        />
        <span
          ref={movingDotRef}
          aria-hidden="true"
          className="absolute left-[4px] top-0 w-2 h-2 rounded-full will-change-transform pointer-events-none z-10"
          style={{
            transform: `translate3d(-50%, ${RAIL_TOP}px, 0) translateY(-50%)`,
            backgroundColor: 'var(--wf-text)',
            boxShadow: '0 0 0 3px var(--wf-bg)',
          }}
        />

        {groups.map((group) => (
          <div
            key={group.year}
            className="grid grid-cols-1 sm:grid-cols-[3.75rem_1fr] gap-y-2 sm:gap-x-5 items-baseline"
          >
            <div className="relative">
              <span
                aria-hidden="true"
                className="absolute left-[-24px] top-[11px] w-1.5 h-1.5 rounded-full border z-[5] pointer-events-none"
                style={{
                  transform: 'translate(-50%, -50%)',
                  backgroundColor: 'var(--wf-bg)',
                  borderColor: 'var(--wf-border-strong)',
                }}
              />
              <span
                className="block text-xs leading-[22px] tracking-[0.1em] tabular-nums wf-fade-up"
                style={{
                  color: 'var(--wf-text-muted)',
                  transitionDelay: `${itemCounter * 60}ms`,
                }}
              >
                {group.year}
              </span>
            </div>

            <div className="space-y-4 sm:space-y-5">
              {group.items.map((item) => {
                const delay = itemCounter * 60;
                itemCounter += 1;
                const isClickable = Boolean(item.projectId && onOpenProject);

                if (isClickable) {
                  return (
                    <button
                      key={`${group.year}-${item.zh}`}
                      type="button"
                      onClick={() => onOpenProject?.(item.projectId!)}
                      className="wf-fade-up group block text-left w-full focus:outline-none"
                      style={{ transitionDelay: `${delay}ms` }}
                    >
                      <p
                        className="font-serif text-[15px] sm:text-base leading-relaxed group-hover:opacity-75 transition-opacity"
                        style={{ color: 'var(--wf-text)' }}
                      >
                        <span className="underline decoration-transparent group-hover:decoration-current underline-offset-4 transition-colors duration-200">
                          {item.zh}
                        </span>
                        <span
                          aria-hidden="true"
                          className="ml-1 text-xs opacity-45 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all duration-200 inline-block whitespace-nowrap"
                        >
                          ↗
                        </span>
                      </p>
                      <p
                        className="text-xs sm:text-[13px] leading-relaxed mt-0.5 group-hover:opacity-80 transition-opacity"
                        style={{ color: 'var(--wf-text-muted)' }}
                      >
                        {item.en}
                      </p>
                    </button>
                  );
                }

                return (
                  <div
                    key={`${group.year}-${item.zh}`}
                    className="wf-fade-up"
                    style={{ transitionDelay: `${delay}ms` }}
                  >
                    <p
                      className="font-serif text-[15px] sm:text-base leading-relaxed"
                      style={{ color: 'var(--wf-text)' }}
                    >
                      {item.zh}
                    </p>
                    <p
                      className="text-xs sm:text-[13px] leading-relaxed mt-0.5"
                      style={{ color: 'var(--wf-text-muted)' }}
                    >
                      {item.en}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export const AboutPage: React.FC<AboutPageProps> = ({
  appSettings,
  getAssetUrl,
  renderContentBlocks,
  onNavigate,
  onOpenProject,
  footer,
}) => {
  const coverRaw =
    appSettings?.aboutCover || appSettings?.aboutCoverImageUrl || appSettings?.aboutHeroImage || '';
  const coverSrc = coverRaw ? getAssetUrl(coverRaw) : '';
  const hasRealCover = !isPlaceholderImage(coverSrc);
  const updatedDate = appSettings?.aboutUpdatedAt || '2026/12/22';

  const [mounted, setMounted] = useState(false);
  const introRef = useRef<HTMLDivElement>(null);
  const [introVisible, setIntroVisible] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    const el = introRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIntroVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className="min-h-[calc(100dvh-3.5rem)] flex flex-col transition-colors duration-300"
      style={{ backgroundColor: 'var(--wf-bg)' }}
    >
      <style>{`
        .wf-hero-fade {
          opacity: 0;
          transition: opacity 0.65s ease-out;
        }
        .wf-hero-fade.is-open {
          opacity: 1;
        }
        .wf-mask-rise {
          transform: translateY(105%);
          opacity: 0;
          transition: transform 0.7s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.55s ease;
        }
        .wf-mask-rise.is-open {
          transform: translateY(0);
          opacity: 1;
        }
        .wf-hairline {
          transform: scaleX(0);
          transition: transform 0.75s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .wf-reveal-block.is-visible .wf-hairline {
          transform: scaleX(1);
        }
        .wf-fade-up {
          opacity: 0;
          transform: translateY(12px);
          filter: blur(3px);
          transition:
            opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1),
            transform 0.6s cubic-bezier(0.22, 1, 0.36, 1),
            filter 0.6s cubic-bezier(0.22, 1, 0.36, 1);
        }
        .wf-reveal-block.is-visible .wf-fade-up {
          opacity: 1;
          transform: translateY(0);
          filter: blur(0);
        }
        @media (prefers-reduced-motion: reduce) {
          .wf-hero-fade,
          .wf-mask-rise,
          .wf-hairline,
          .wf-fade-up {
            transition: none !important;
            transform: none !important;
            filter: none !important;
            opacity: 1 !important;
          }
        }
      `}</style>

      <div
        className={`relative w-full h-56 sm:h-72 md:h-80 overflow-hidden bg-gradient-to-br from-[#000053] via-[#06064a] to-[#0f103f] select-none wf-hero-fade ${
          mounted ? 'is-open' : ''
        }`}
      >
        {hasRealCover && (
          <>
            <img
              src={coverSrc}
              alt="about"
              draggable={false}
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              className="w-full h-full object-cover object-[50%_50%] md:object-[50%_62%] select-none"
            />
            <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/45 via-black/15 to-transparent pointer-events-none" />
          </>
        )}
        <div className="absolute inset-0 max-w-3xl mx-auto px-5 sm:px-8 flex flex-col justify-end pb-7 sm:pb-8">
          <div className="overflow-hidden">
            <h1
              className={`font-serif text-3xl sm:text-4xl text-white tracking-tight drop-shadow-[0_1px_10px_rgba(0,0,0,0.4)] wf-mask-rise ${
                mounted ? 'is-open' : ''
              }`}
              style={{ transitionDelay: '140ms' }}
            >
              about
            </h1>
          </div>
          <div className="overflow-hidden">
            <p
              className={`text-xs tracking-[0.18em] text-white/90 mt-1 drop-shadow-[0_1px_8px_rgba(0,0,0,0.4)] wf-mask-rise ${
                mounted ? 'is-open' : ''
              }`}
              style={{ transitionDelay: '220ms' }}
            >
              w. folio
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-3xl w-full mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-16 flex-1">
        <div
          ref={introRef}
          className={`wf-reveal-block ${introVisible ? 'is-visible' : ''}`}
        >
          <div className="flex items-baseline justify-between gap-4 pb-3 relative flex-nowrap">
            <span
              className="font-serif text-base sm:text-lg tracking-[0.08em] whitespace-nowrap wf-fade-up"
              style={{ color: 'var(--wf-text)' }}
            >
              LIWEI HSU
            </span>
            <span
              className="text-xs tracking-[0.1em] tabular-nums whitespace-nowrap shrink-0 wf-fade-up"
              style={{ color: 'var(--wf-text-muted)', transitionDelay: '60ms' }}
            >
              {updatedDate}
            </span>
            <span
              className="wf-hairline block absolute bottom-0 inset-x-0 h-px origin-left"
              style={{ backgroundColor: 'var(--wf-border)' }}
            />
          </div>

          <p
            className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] sm:text-xs tracking-[0.04em] mt-4 mb-7 wf-fade-up"
            style={{ color: 'var(--wf-text-muted)', transitionDelay: '100ms' }}
          >
            {METADATA_INLINE.map((part, idx) => (
              <React.Fragment key={part}>
                {idx > 0 && (
                  <span
                    aria-hidden="true"
                    className="w-[3px] h-[3px] rounded-full opacity-50"
                    style={{ backgroundColor: 'var(--wf-text-subtle)' }}
                  />
                )}
                <span>{part}</span>
              </React.Fragment>
            ))}
          </p>

          <div
            className="font-serif text-[15px] sm:text-base leading-[1.95] space-y-5 wf-fade-up"
            style={{ color: 'var(--wf-text-body)', transitionDelay: '160ms' }}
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
        </div>

        <TimelineSection title="AWARDS" groups={AWARDS} onOpenProject={onOpenProject} />
        <TimelineSection title="EXHIBITIONS" groups={EXHIBITIONS} onOpenProject={onOpenProject} />
        <TimelineSection title="EXPERIENCE" groups={EXPERIENCE} onOpenProject={onOpenProject} />

        <div
          className="mt-16 pt-10 border-t flex flex-col items-center gap-6"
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
              className="hover:opacity-65 hover:-translate-y-0.5 transition-all duration-200"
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
              className="hover:opacity-65 hover:-translate-y-0.5 transition-all duration-200"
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
              className="hover:opacity-65 hover:-translate-y-0.5 transition-all duration-200"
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
              className="hover:opacity-65 hover:-translate-y-0.5 transition-all duration-200"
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
