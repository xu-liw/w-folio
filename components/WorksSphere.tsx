import React, { useEffect, useMemo, useRef, useState } from 'react';

export interface SphereItem {
  id: string;
  src: string;
  title?: string;
  subtitle?: string;
  onClick?: () => void;
}

interface WorksSphereProps {
  items: SphereItem[];
  getAssetUrl?: (path: string) => string;
  paused?: boolean;
}

interface SpherePoint {
  x: number;
  y: number;
  z: number;
  scatterX: number;
  scatterY: number;
  scatterZ: number;
}

const generatePoints = (count: number): SpherePoint[] => {
  if (count <= 0) return [];
  const points: SpherePoint[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const y = count === 1 ? 0 : 1 - (i / (count - 1)) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;

    const scatterAngle = (i * 2.39996) % (Math.PI * 2);
    const scatterDist = 1.85 + (i % 3) * 0.4;

    points.push({
      x,
      y,
      z,
      scatterX: Math.cos(scatterAngle) * scatterDist,
      scatterY: Math.sin(scatterAngle) * scatterDist * 0.72,
      scatterZ: (i % 2 === 0 ? 1 : -1) * 0.75,
    });
  }

  return points;
};

export const WorksSphere: React.FC<WorksSphereProps> = ({
  items,
  getAssetUrl,
  paused = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rotationRef = useRef({ rx: -0.14, ry: 0.25 });
  const dragRef = useRef({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    vx: 0,
    vy: 0,
  });
  const introStartRef = useRef<number | null>(null);
  const [frame, setFrame] = useState({ rx: -0.14, ry: 0.25, intro: 0 });
  const [radius, setRadius] = useState(112);
  const [hoveredItem, setHoveredItem] = useState<SphereItem | null>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  const visibleItems = useMemo(
    () => items.filter((item) => !failedIds[item.id]),
    [items, failedIds]
  );

  const points = useMemo(
    () => generatePoints(visibleItems.length),
    [visibleItems.length]
  );

  useEffect(() => {
    const updateSize = () => {
      const width = containerRef.current?.clientWidth || window.innerWidth;
      if (width < 420) setRadius(96);
      else if (width < 640) setRadius(112);
      else if (width < 1024) setRadius(126);
      else setRadius(136);
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  useEffect(() => {
    introStartRef.current = performance.now();
  }, [visibleItems.length]);

  useEffect(() => {
    let rafId = 0;

    const tick = (now: number) => {
      if (introStartRef.current === null) {
        introStartRef.current = now;
      }
      const elapsed = now - introStartRef.current;
      const rawT = Math.min(1, elapsed / 1150);
      const easedIntro = 1 - Math.pow(1 - rawT, 3);

      const dragging = dragRef.current.active;
      const isPaused = paused || userPaused || Boolean(hoveredItem);

      if (!dragging) {
        if (!isPaused) {
          rotationRef.current.ry += 0.0028;
        }
        rotationRef.current.ry += dragRef.current.vx;
        rotationRef.current.rx += dragRef.current.vy;
        dragRef.current.vx *= 0.94;
        dragRef.current.vy *= 0.94;
        rotationRef.current.rx = Math.max(
          -0.9,
          Math.min(0.9, rotationRef.current.rx)
        );
      }

      setFrame({
        rx: rotationRef.current.rx,
        ry: rotationRef.current.ry,
        intro: easedIntro,
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [paused, userPaused, hoveredItem]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.active = true;
    dragRef.current.moved = false;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    dragRef.current.vx = 0;
    dragRef.current.vy = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.lastX;
    const dy = e.clientY - dragRef.current.lastY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragRef.current.moved = true;
    }
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;

    const sens = 0.0065;
    rotationRef.current.ry += dx * sens;
    rotationRef.current.rx = Math.max(
      -0.9,
      Math.min(0.9, rotationRef.current.rx - dy * sens * 0.65)
    );
    dragRef.current.vx = dx * sens * 0.35;
    dragRef.current.vy = -dy * sens * 0.2;
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const cosX = Math.cos(frame.rx);
  const sinX = Math.sin(frame.rx);
  const cosY = Math.cos(frame.ry);
  const sinY = Math.sin(frame.ry);

  const rendered = visibleItems.map((item, idx) => {
    const pt = points[idx] || {
      x: 0,
      y: 0,
      z: 0,
      scatterX: 0,
      scatterY: 0,
      scatterZ: 0,
    };
    const ix = pt.scatterX + (pt.x - pt.scatterX) * frame.intro;
    const iy = pt.scatterY + (pt.y - pt.scatterY) * frame.intro;
    const iz = pt.scatterZ + (pt.z - pt.scatterZ) * frame.intro;

    const rx1 = ix * cosY + iz * sinY;
    const rz1 = -ix * sinY + iz * cosY;
    const ry2 = iy * cosX - rz1 * sinX;
    const rz2 = iy * sinX + rz1 * cosX;

    const depth = (rz2 + 1) / 2;
    const scale = 0.68 + depth * 0.42;
    const opacity = (0.34 + depth * 0.66) * Math.min(1, frame.intro * 1.15);
    const zIndex = Math.round(depth * 100);
    const tx = rx1 * radius;
    const ty = ry2 * radius;
    const imgSrc = getAssetUrl ? getAssetUrl(item.src) : item.src;

    return {
      item,
      imgSrc,
      tx,
      ty,
      scale,
      opacity,
      zIndex,
    };
  });

  return (
    <div className="w-full isolate z-0 flex flex-col items-center select-none">
      <style>{`
        @keyframes wfCaptionRise {
          0% { opacity: 0; transform: translate3d(0, 6px, 0); }
          100% { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        .wf-caption-rise {
          animation: wfCaptionRise 220ms ease-out both;
        }
      `}</style>

      <div
        ref={containerRef}
        className="relative w-full h-[340px] sm:h-[390px] md:h-[430px] flex items-center justify-center touch-pan-y cursor-grab active:cursor-grabbing overflow-hidden"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => {
          handlePointerUp();
          setHoveredItem(null);
        }}
        onPointerCancel={handlePointerUp}
      >
        {rendered.map(({ item, imgSrc, tx, ty, scale, opacity, zIndex }) => (
          <button
            key={item.id}
            type="button"
            onMouseEnter={() => setHoveredItem(item)}
            onMouseLeave={() => setHoveredItem(null)}
            onClick={(e) => {
              e.stopPropagation();
              if (dragRef.current.moved) return;
              setUserPaused((prev) => !prev);
              item.onClick?.();
            }}
            style={{
              transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`,
              opacity,
              zIndex,
            }}
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 p-0 bg-transparent border-0 focus:outline-none will-change-transform"
          >
            <img
              src={imgSrc}
              alt={item.title || ''}
              draggable={false}
              onError={() =>
                setFailedIds((prev) => ({ ...prev, [item.id]: true }))
              }
              onContextMenu={(e) => e.preventDefault()}
              onDragStart={(e) => e.preventDefault()}
              className="max-w-[68px] max-h-[68px] sm:max-w-[82px] sm:max-h-[82px] md:max-w-[92px] md:max-h-[92px] w-auto h-auto object-contain block shadow-[0_8px_24px_rgba(0,0,40,0.08)] select-none"
            />
          </button>
        ))}
      </div>

      <div className="min-h-[44px] mt-4 pb-[env(safe-area-inset-bottom)] flex flex-col items-center justify-center text-center px-4">
        {hoveredItem ? (
          <div key={hoveredItem.id} className="wf-caption-rise">
            <p className="font-serif text-sm text-[#000053] leading-snug">
              {hoveredItem.title}
            </p>
            {hoveredItem.subtitle && (
              <p className="text-[11px] text-stone-500 mt-0.5 leading-snug">
                {hoveredItem.subtitle}
              </p>
            )}
          </div>
        ) : (
          <p className="text-[10px] tracking-[0.26em] uppercase text-stone-400">
            drag to rotate
          </p>
        )}
      </div>
    </div>
  );
};

export default WorksSphere;
