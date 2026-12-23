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

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface SpherePoint extends Vec3 {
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

const rotateVec = (p: Vec3, angleY: number, angleX: number): Vec3 => {
  let { x, y, z } = p;
  if (angleY !== 0) {
    const cosY = Math.cos(angleY);
    const sinY = Math.sin(angleY);
    const nx = x * cosY + z * sinY;
    const nz = -x * sinY + z * cosY;
    x = nx;
    z = nz;
  }
  if (angleX !== 0) {
    const cosX = Math.cos(angleX);
    const sinX = Math.sin(angleX);
    const ny = y * cosX - z * sinX;
    const nz = y * sinX + z * cosX;
    y = ny;
    z = nz;
  }
  return { x, y, z };
};

export const WorksSphere: React.FC<WorksSphereProps> = ({
  items,
  getAssetUrl,
  paused = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rotatedPointsRef = useRef<Vec3[]>([]);
  const dragRef = useRef({
    active: false,
    moved: false,
    lastX: 0,
    lastY: 0,
    vx: 0,
    vy: 0,
  });
  const introStartRef = useRef<number | null>(null);
  const [, setTick] = useState(0);
  const introRef = useRef(0);
  const [radius, setRadius] = useState(112);
  const [hoveredItem, setHoveredItem] = useState<SphereItem | null>(null);
  const [userPaused, setUserPaused] = useState(false);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  const visibleItems = useMemo(
    () => items.filter((item) => !failedIds[item.id]),
    [items, failedIds]
  );

  const basePoints = useMemo(
    () => generatePoints(visibleItems.length),
    [visibleItems.length]
  );

  useEffect(() => {
    rotatedPointsRef.current = basePoints.map((pt) =>
      rotateVec({ x: pt.x, y: pt.y, z: pt.z }, 0.25, -0.14)
    );
    introStartRef.current = performance.now();
  }, [basePoints]);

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
    let rafId = 0;

    const loop = (now: number) => {
      if (introStartRef.current === null) {
        introStartRef.current = now;
      }
      const elapsed = now - introStartRef.current;
      const rawT = Math.min(1, elapsed / 1150);
      introRef.current = 1 - Math.pow(1 - rawT, 3);

      const dragging = dragRef.current.active;
      const isPaused = paused || userPaused || Boolean(hoveredItem);

      let dY = 0;
      let dX = 0;

      if (!dragging) {
        if (!isPaused) {
          dY += 0.0028;
        }
        dY += dragRef.current.vx;
        dX += dragRef.current.vy;
        dragRef.current.vx *= 0.94;
        dragRef.current.vy *= 0.94;
      }

      if (dY !== 0 || dX !== 0) {
        rotatedPointsRef.current = rotatedPointsRef.current.map((pt) =>
          rotateVec(pt, dY, dX)
        );
      }

      setTick((t) => (t + 1) % 1000000);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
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
    const dY = dx * sens;
    const dX = -dy * sens;

    rotatedPointsRef.current = rotatedPointsRef.current.map((pt) =>
      rotateVec(pt, dY, dX)
    );

    dragRef.current.vx = dY * 0.35;
    dragRef.current.vy = dX * 0.35;
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  const intro = introRef.current;

  const rendered = visibleItems.map((item, idx) => {
    const base = basePoints[idx] || {
      x: 0,
      y: 0,
      z: 0,
      scatterX: 0,
      scatterY: 0,
      scatterZ: 0,
    };
    const rot = rotatedPointsRef.current[idx] || { x: base.x, y: base.y, z: base.z };

    const ix = base.scatterX + (rot.x - base.scatterX) * intro;
    const iy = base.scatterY + (rot.y - base.scatterY) * intro;
    const iz = base.scatterZ + (rot.z - base.scatterZ) * intro;

    const depth = (iz + 1) / 2;
    const scale = 0.68 + depth * 0.42;
    const opacity = (0.34 + depth * 0.66) * Math.min(1, intro * 1.15);
    const zIndex = Math.round(depth * 100);
    const tx = ix * radius;
    const ty = iy * radius;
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
