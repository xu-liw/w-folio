import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

interface BackToTopOrbProps {
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
}

const RING_SIZE = 44;
const STROKE_WIDTH = 1.6;
const RADIUS = (RING_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export const BackToTopOrb: React.FC<BackToTopOrbProps> = ({ scrollContainerRef }) => {
  const [visible, setVisible] = useState(false);
  const circleRef = useRef<SVGCircleElement>(null);
  const lastScrollElRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let ticking = false;

    const update = () => {
      const el = scrollContainerRef?.current || lastScrollElRef.current;
      const scrollTop = el
        ? el.scrollTop
        : window.scrollY || document.documentElement.scrollTop || 0;
      const maxScroll = el
        ? Math.max(el.scrollHeight - el.clientHeight, 1)
        : Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);

      const progress = Math.max(0, Math.min(1, scrollTop / maxScroll));
      setVisible(scrollTop > 180);

      if (circleRef.current) {
        circleRef.current.style.strokeDashoffset = String(CIRCUMFERENCE * (1 - progress));
      }
    };

    const onScroll = (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target && typeof target.scrollTop === 'number' && target.scrollHeight > target.clientHeight) {
        lastScrollElRef.current = target;
      }
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        update();
        ticking = false;
      });
    };

    update();
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      document.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', onScroll);
    };
  }, [scrollContainerRef]);

  const handleClick = () => {
    const el = scrollContainerRef?.current || lastScrollElRef.current;
    if (el) {
      el.scrollTo({ top: 0, behavior: 'smooth' });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      <style>{`
        .wf-glass-orb {
          background:
            radial-gradient(circle at 30% 24%, rgba(255, 255, 255, 0.72) 0%, rgba(255, 255, 255, 0.24) 48%, rgba(255, 255, 255, 0.1) 100%);
          backdrop-filter: blur(18px) saturate(180%);
          -webkit-backdrop-filter: blur(18px) saturate(180%);
          border: 0;
          box-shadow:
            0 10px 28px rgba(0, 0, 83, 0.14),
            0 2px 6px rgba(0, 0, 83, 0.08),
            inset 0 0 0 1px rgba(255, 255, 255, 0.7),
            inset 0 1px 1px rgba(255, 255, 255, 0.9),
            inset 0 -4px 10px rgba(0, 0, 83, 0.08);
        }
        [data-theme='dark'] .wf-glass-orb {
          background:
            radial-gradient(circle at 30% 24%, rgba(255, 255, 255, 0.26) 0%, rgba(255, 255, 255, 0.08) 52%, rgba(0, 0, 70, 0.22) 100%);
          border: 0;
          box-shadow:
            0 12px 30px rgba(0, 0, 0, 0.42),
            0 2px 8px rgba(0, 0, 0, 0.28),
            inset 0 0 0 1px rgba(255, 255, 255, 0.26),
            inset 0 1px 1px rgba(255, 255, 255, 0.32),
            inset 0 -4px 12px rgba(0, 0, 0, 0.26);
        }
      `}</style>
      <button
        type="button"
        onClick={handleClick}
        aria-label="Back to top"
        className={`wf-glass-orb group fixed right-5 bottom-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:right-8 sm:bottom-8 z-[60] w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 ease-out focus:outline-none ${
          visible
            ? 'opacity-100 scale-100 pointer-events-auto'
            : 'opacity-0 scale-75 pointer-events-none'
        }`}
        style={{ color: 'var(--wf-text)' }}
      >
        <svg
          width={RING_SIZE}
          height={RING_SIZE}
          viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
        >
          <circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.14"
            strokeWidth={STROKE_WIDTH}
          />
          <circle
            ref={circleRef}
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={RADIUS}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.68"
            strokeWidth={STROKE_WIDTH}
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE}
          />
        </svg>

        <svg
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth={1.7}
          stroke="currentColor"
          className="w-4 h-4 relative transition-transform duration-200 group-hover:-translate-y-0.5"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4.5 10.5 12 3m0 0 7.5 7.5M12 3v18"
          />
        </svg>
      </button>
    </>,
    document.body
  );
};

export default BackToTopOrb;
