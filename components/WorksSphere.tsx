import React, { useEffect, useRef, useState } from 'react';

export interface SphereItem {
  id: string;
  projectId: string;
  name: string;
  zhTitle: string;
  imageUrl: string;
}

interface WorksSphereProps {
  items: SphereItem[];
  getAssetUrl: (url: string | undefined) => string;
  onSelectItem: (item: SphereItem, rect: DOMRect) => void;
  paused?: boolean;
}

const WorksSphere: React.FC<WorksSphereProps> = ({
  items,
  getAssetUrl,
  onSelectItem,
  paused = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const rotationRef = useRef({ x: -0.16, y: 0 });
  const velocityRef = useRef({ x: 0, y: 0.0024 });
  const dragRef = useRef({
    active: false,
    lastX: 0,
    lastY: 0,
    movedDistance: 0,
  });
  const hoveredRef = useRef<string | null>(null);
  const pausedRef = useRef(paused);
  const [hoveredItem, setHoveredItem] = useState<SphereItem | null>(null);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    let rafId = 0;
    const count = Math.max(items.length, 1);
    const startTime = performance.now();
    const convergeDuration = 1150;

    const coords = items.map((_, i) => {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      return {
        x: Math.sin(phi) * Math.cos(theta),
        y: Math.cos(phi),
        z: Math.sin(phi) * Math.sin(theta),
      };
    });

    const scatter = items.map((_, i) => {
      const baseAngle = (i / count) * Math.PI * 2;
      const angle = baseAngle + (Math.random() - 0.5) * 0.55;
      const dist = 0.72 + Math.random() * 0.28;
      return {
        nx: Math.cos(angle) * dist,
        ny: Math.sin(angle) * dist,
        delay: (i % 5) * 45 + Math.random() * 60,
        rot: (Math.random() - 0.5) * 18,
      };
    });

    const tick = (now: number) => {
      const container = containerRef.current;
      if (container) {
        const width = container.clientWidth;
        const height = container.clientHeight;
        const radius = Math.max(108, Math.min(235, Math.min(width, height) * 0.36));

        if (!dragRef.current.active && !pausedRef.current) {
          if (!hoveredRef.current) {
            rotationRef.current.y += velocityRef.current.y;
            rotationRef.current.x += velocityRef.current.x;
          }
          velocityRef.current.x *= 0.94;
          velocityRef.current.y = velocityRef.current.y * 0.96 + 0.0022 * 0.04;
        }

        const cosY = Math.cos(rotationRef.current.y);
        const sinY = Math.sin(rotationRef.current.y);
        const cosX = Math.cos(rotationRef.current.x);
        const sinX = Math.sin(rotationRef.current.x);

        coords.forEach((p, idx) => {
          const el = itemRefs.current[idx];
          if (!el) return;

          const s = scatter[idx];
          const elapsed = now - startTime - s.delay;
          const rawT = Math.max(0, Math.min(1, elapsed / convergeDuration));
          const eased = 1 - Math.pow(1 - rawT, 3);
          const fadeIn = Math.max(0, Math.min(1, elapsed / 380));

          const x1 = p.x * cosY + p.z * sinY;
          const z1 = -p.x * sinY + p.z * cosY;
          const y2 = p.y * cosX - z1 * sinX;
          const z2 = p.y * sinX + z1 * cosX;

          const depth = (z2 + 1) / 2;
          const isHovered = hoveredRef.current === items[idx]?.id;
          const targetScale = (0.58 + depth * 0.48) * (isHovered ? 1.14 : 1);
          const targetOpacity = isHovered ? 1 : 0.22 + depth * 0.78;
          const targetTx = x1 * radius;
          const targetTy = y2 * radius;

          const startTx = s.nx * (width * 0.46);
          const startTy = s.ny * (height * 0.44);

          const tx = startTx + (targetTx - startTx) * eased;
          const ty = startTy + (targetTy - startTy) * eased;
          const scale = 0.85 + (targetScale - 0.85) * eased;
          const rot = s.rot * (1 - eased);
          const opacity = targetOpacity * fadeIn;

          el.style.transform = `translate3d(calc(-50% + ${tx}px), calc(-50% + ${ty}px), 0) scale(${scale}) rotate(${rot}deg)`;
          el.style.opacity = `${opacity}`;
          el.style.zIndex = `${isHovered ? 120 : Math.round(depth * 80) + 1}`;
        });
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [items]);

  const handlePointerDown = (e: React.PointerEvent) => {
    dragRef.current.active = true;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    dragRef.current.movedDistance = 0;
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    dragRef.current.movedDistance += Math.hypot(dx, dy);

    const sensitivity = 0.0052;
    rotationRef.current.y += dx * sensitivity;
    if (e.pointerType === 'mouse') {
      rotationRef.current.x = Math.max(-1.1, Math.min(1.1, rotationRef.current.x - dy * sensitivity));
      velocityRef.current.x = -dy * sensitivity * 0.65;
    }
    velocityRef.current.y = dx * sensitivity * 0.65;
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  return (
    <div className="w-full flex flex-col">
      <style>{`
        @keyframes wfCaptionRise {
          0% {
            opacity: 0;
            transform: translate3d(0, 14px, 0);
          }
          100% {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
      `}</style>

      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="relative isolate z-0 w-full h-[46dvh] min-h-[280px] max-h-[420px] md:h-[58dvh] md:min-h-[380px] md:max-h-[600px] select-none touch-pan-y cursor-grab active:cursor-grabbing overflow-hidden"
      >
        {items.map((item, idx) => (
          <button
            key={item.id}
            ref={el => {
              itemRefs.current[idx] = el;
            }}
            type="button"
            onMouseEnter={() => {
              hoveredRef.current = item.id;
              setHoveredItem(item);
            }}
            onMouseLeave={() => {
              hoveredRef.current = null;
              setHoveredItem(null);
            }}
            onClick={e => {
              if (dragRef.current.movedDistance > 8) return;
              const rect = e.currentTarget.getBoundingClientRect();
              onSelectItem(item, rect);
            }}
            className="absolute left-1/2 top-1/2 p-0 bg-white/70 border border-stone-200/80 shadow-sm hover:shadow-md transition-shadow duration-200 focus:outline-none cursor-pointer will-change-transform"
          >
            <img
              src={getAssetUrl(item.imageUrl || '/images/lg/coming_soon.png')}
              alt={item.name}
              draggable={false}
              referrerPolicy="no-referrer"
              onError={e => {
                (e.target as HTMLImageElement).src = getAssetUrl('/images/lg/coming_soon.png');
              }}
              className="block w-auto h-auto max-w-[70px] max-h-[70px] md:max-w-[96px] md:max-h-[96px] object-contain"
            />
          </button>
        ))}
      </div>

      <div className="min-h-16 pt-2 pb-[calc(1rem+env(safe-area-inset-bottom))] shrink-0 flex items-center justify-center px-6 text-center overflow-hidden">
        <div
          key={hoveredItem ? hoveredItem.id : 'idle'}
          style={{ animation: 'wfCaptionRise 320ms cubic-bezier(0.22, 1, 0.36, 1) both' }}
          className="w-full"
        >
          {hoveredItem ? (
            <>
              <p className="font-serif text-sm md:text-base font-bold text-[#000053] leading-snug">
                {hoveredItem.name}
              </p>
              <p className="font-sans text-xs text-stone-500 mt-0.5 truncate">
                {hoveredItem.zhTitle}
              </p>
            </>
          ) : (
            <p className="font-sans text-[11px] tracking-[0.2em] uppercase text-stone-400">
              drag to rotate
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default WorksSphere;
