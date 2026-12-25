import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const INTERACTIVE_SELECTOR =
  'a, button, select, input, textarea, [role="button"], [data-cursor="hover"]';

export const CustomCursor: React.FC = () => {
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressing, setPressing] = useState(false);

  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const targetRef = useRef({ x: -100, y: -100 });
  const currentRef = useRef({ x: -100, y: -100 });
  const rafRef = useRef<number>(0);

  useEffect(() => {
    const finePointer = window.matchMedia('(pointer: fine)');
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const check = () => setEnabled(finePointer.matches && !reduceMotion.matches);
    check();
    finePointer.addEventListener('change', check);
    reduceMotion.addEventListener('change', check);
    return () => {
      finePointer.removeEventListener('change', check);
      reduceMotion.removeEventListener('change', check);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;

    document.documentElement.classList.add('wf-hide-cursor');

    const onMove = (e: MouseEvent) => {
      targetRef.current = { x: e.clientX, y: e.clientY };
      setVisible(true);
      const target = e.target as HTMLElement | null;
      setHovering(Boolean(target && target.closest(INTERACTIVE_SELECTOR)));
    };

    const onLeave = () => setVisible(false);
    const onDown = () => setPressing(true);
    const onUp = () => setPressing(false);

    const tick = () => {
      currentRef.current.x += (targetRef.current.x - currentRef.current.x) * 0.18;
      currentRef.current.y += (targetRef.current.y - currentRef.current.y) * 0.18;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetRef.current.x}px, ${targetRef.current.y}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${currentRef.current.x}px, ${currentRef.current.y}px, 0) translate(-50%, -50%)`;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    window.addEventListener('mousedown', onDown);
    window.addEventListener('mouseup', onUp);
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      document.documentElement.classList.remove('wf-hide-cursor');
      window.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseleave', onLeave);
      window.removeEventListener('mousedown', onDown);
      window.removeEventListener('mouseup', onUp);
      cancelAnimationFrame(rafRef.current);
    };
  }, [enabled]);

  if (!enabled || typeof document === 'undefined') return null;

  const ringSize = hovering ? (pressing ? 38 : 44) : pressing ? 22 : 28;

  return createPortal(
    <>
      <style>{`
        html.wf-hide-cursor,
        html.wf-hide-cursor * {
          cursor: none !important;
        }
      `}</style>
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-[9999] transition-opacity duration-200"
        style={{ opacity: visible ? 1 : 0 }}
      >
        <div
          ref={ringRef}
          className="fixed top-0 left-0 rounded-full border will-change-transform transition-[width,height,background-color,border-color,opacity] duration-200 ease-out"
          style={{
            width: `${ringSize}px`,
            height: `${ringSize}px`,
            borderColor: 'var(--wf-text)',
            opacity: hovering ? 0.6 : 0.35,
            backgroundColor: hovering ? 'rgba(128, 128, 160, 0.1)' : 'transparent',
          }}
        />
        <div
          ref={dotRef}
          className="fixed top-0 left-0 rounded-full will-change-transform transition-[width,height,opacity] duration-150 ease-out"
          style={{
            width: hovering ? '5px' : '6px',
            height: hovering ? '5px' : '6px',
            backgroundColor: 'var(--wf-text)',
            opacity: hovering ? 0.95 : 0.85,
          }}
        />
      </div>
    </>,
    document.body
  );
};

export default CustomCursor;
