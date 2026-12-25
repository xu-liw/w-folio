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
  size?: 'default' | 'hero';
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface SpherePoint {
  current: Vec3;
  target: Vec3;
  scatter: Vec3;
}

const DRAG_THRESHOLD = 8;

const EARTH_TILT_RAD = (23.5 * Math.PI) / 180;
const SPIN_AXIS: Vec3 = {
  x: Math.sin(EARTH_TILT_RAD),
  y: Math.cos(EARTH_TILT_RAD),
  z: 0,
};

const SPHERE_RADIUS = {
  default: {
    mobile: 128,
    tablet: 132,
  },
  hero: {
    mobile: 132,
    tablet: 140,
    desktop: 185,
  },
};

const RAD_TO_DEG = 180 / Math.PI;

const generatePoints = (count: number): SpherePoint[] => {
  if (count <= 0) return [];
  const points: SpherePoint[] = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));

  for (let i = 0; i < count; i++) {
    const y = count === 1 ? 0 : 1 - ((i + 0.5) / count) * 2;
    const radius = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = goldenAngle * i;
    const x = Math.cos(theta) * radius;
    const z = Math.sin(theta) * radius;

    const scatterAngle = (i * 2.39996) % (Math.PI * 2);
    const scatterDist = 1.9 + (i % 3) * 0.45;
    const scatter = {
      x: Math.cos(scatterAngle) * scatterDist,
      y: Math.sin(scatterAngle) * scatterDist * 0.75,
      z: (i % 2 === 0 ? 1 : -1) * 0.8,
    };

    points.push({
      current: { x, y, z },
      target: { x, y, z },
      scatter,
    });
  }

  return points;
};

const rotateVec = (v: Vec3, ax: number, ay: number): void => {
  if (ay !== 0) {
    const cosY = Math.cos(ay);
    const sinY = Math.sin(ay);
    const nx = v.x * cosY + v.z * sinY;
    const nz = -v.x * sinY + v.z * cosY;
    v.x = nx;
    v.z = nz;
  }
  if (ax !== 0) {
    const cosX = Math.cos(ax);
    const sinX = Math.sin(ax);
    const ny = v.y * cosX - v.z * sinX;
    const nz = v.y * sinX + v.z * cosX;
    v.y = ny;
    v.z = nz;
  }
};

const rotateAroundAxis = (v: Vec3, axis: Vec3, angle: number): void => {
  if (angle === 0) return;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const oneMinusC = 1 - c;

  const dot = axis.x * v.x + axis.y * v.y + axis.z * v.z;
  const cx = axis.y * v.z - axis.z * v.y;
  const cy = axis.z * v.x - axis.x * v.z;
  const cz = axis.x * v.y - axis.y * v.x;

  const nx = v.x * c + cx * s + axis.x * dot * oneMinusC;
  const ny = v.y * c + cy * s + axis.y * dot * oneMinusC;
  const nz = v.z * c + cz * s + axis.z * dot * oneMinusC;

  v.x = nx;
  v.y = ny;
  v.z = nz;
};

const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

export const WorksSphere: React.FC<WorksSphereProps> = ({
  items,
  getAssetUrl,
  paused = false,
  size = 'default',
}) => {
  const isHero = size === 'hero';
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pointsRef = useRef<SpherePoint[]>([]);
  const radiusRef = useRef(isHero ? SPHERE_RADIUS.hero.desktop : 200);
  const introStartRef = useRef<number | null>(null);
  const hoveredRef = useRef<SphereItem | null>(null);
  const pausedRef = useRef(paused);
  const itemsRef = useRef(items);
  const lastTriggerRef = useRef(0);

  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    vx: 0,
    vy: 0,
    pressedItem: null as SphereItem | null,
  });

  const [hoveredItem, setHoveredItem] = useState<SphereItem | null>(null);
  const [brokenIds, setBrokenIds] = useState<Record<string, boolean>>({});

  const visibleItems = useMemo(
    () => items.filter((item) => !brokenIds[item.id]),
    [items, brokenIds]
  );

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    hoveredRef.current = hoveredItem;
  }, [hoveredItem]);

  useEffect(() => {
    itemsRef.current = visibleItems;
    pointsRef.current = generatePoints(visibleItems.length);
    introStartRef.current = performance.now();
  }, [visibleItems]);

  useEffect(() => {
    const cfg = SPHERE_RADIUS[size];
    const updateSize = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw < 480) {
        radiusRef.current = cfg.mobile;
      } else if (vw < 768) {
        radiusRef.current = cfg.tablet;
      } else if (isHero) {
        radiusRef.current = SPHERE_RADIUS.hero.desktop;
      } else {
        radiusRef.current = clamp(Math.round(Math.min(vh * 0.27, vw * 0.22)), 155, 215);
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [size, isHero]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rotY = -e.deltaX * 0.0024 + e.deltaY * 0.0012;
      const rotX = e.deltaY * 0.0016;
      const pts = pointsRef.current;
      for (let i = 0; i < pts.length; i++) {
        rotateVec(pts[i].current, rotX, rotY);
      }
      dragRef.current.vx = clamp(dragRef.current.vx + rotY * 0.25, -0.06, 0.06);
      dragRef.current.vy = clamp(dragRef.current.vy + rotX * 0.25, -0.06, 0.06);
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, []);

  const triggerItem = (item: SphereItem | null | undefined) => {
    if (!item?.onClick) return;
    const now = performance.now();
    if (now - lastTriggerRef.current < 260) return;
    lastTriggerRef.current = now;
    item.onClick();
  };

  useEffect(() => {
    let rafId = 0;

    const tick = (now: number) => {
      if (introStartRef.current === null) {
        introStartRef.current = now;
      }

      const elapsed = now - introStartRef.current;
      const rawT = Math.min(1, elapsed / 1100);
      const easedIntro = 1 - Math.pow(1 - rawT, 3);

      const drag = dragRef.current;
      const isAutoPaused = pausedRef.current || Boolean(hoveredRef.current);

      let spinAngle = 0;
      let stepX = 0;
      let stepY = 0;

      if (!drag.active) {
        if (!isAutoPaused) {
          spinAngle = 0.0028;
        }
        stepY += drag.vx;
        stepX += drag.vy;
        drag.vx *= 0.94;
        drag.vy *= 0.94;
        if (Math.abs(drag.vx) < 0.00005) drag.vx = 0;
        if (Math.abs(drag.vy) < 0.00005) drag.vy = 0;
      }

      const pts = pointsRef.current;
      const r = radiusRef.current;

      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        if (spinAngle !== 0) {
          rotateAroundAxis(pt.current, SPIN_AXIS, spinAngle);
        }
        if (stepX !== 0 || stepY !== 0) {
          rotateVec(pt.current, stepX, stepY);
        }

        const ix = pt.scatter.x + (pt.current.x - pt.scatter.x) * easedIntro;
        const iy = pt.scatter.y + (pt.current.y - pt.scatter.y) * easedIntro;
        const iz = pt.scatter.z + (pt.current.z - pt.scatter.z) * easedIntro;

        const el = itemRefs.current[i];
        if (!el) continue;

        const len = Math.hypot(ix, iy, iz) || 1;
        const nx = ix / len;
        const ny = iy / len;
        const nz = iz / len;

        const rotY = Math.atan2(nx, nz) * RAD_TO_DEG;
        const rotX = -Math.atan2(ny, Math.hypot(nx, nz)) * RAD_TO_DEG;

        const depth = (nz + 1) / 2;
        const scale = 0.86 + depth * 0.2;
        const opacity = (0.28 + depth * 0.72) * Math.min(1, easedIntro * 1.15);
        const zIndex = Math.round(depth * 100);
        const tx = ix * r;
        const ty = iy * r;
        const tz = iz * r * 0.55;

        el.style.transform = `translate3d(-50%, -50%, 0) perspective(900px) translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, ${tz.toFixed(2)}px) rotateY(${rotY.toFixed(2)}deg) rotateX(${rotX.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
        el.style.opacity = opacity.toFixed(3);
        el.style.zIndex = String(zIndex);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag.active || e.pointerId !== drag.pointerId) return;

      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;

      const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
      if (dist > DRAG_THRESHOLD) {
        drag.moved = true;
      }

      if (drag.moved) {
        const sens = 0.0068;
        const rotY = dx * sens;
        const rotX = -dy * sens;
        const pts = pointsRef.current;
        for (let i = 0; i < pts.length; i++) {
          rotateVec(pts[i].current, rotX, rotY);
        }
        drag.vx = rotY * 0.35;
        drag.vy = rotX * 0.35;
      }
    };

    const handleWindowPointerUp = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag.active || e.pointerId !== drag.pointerId) return;

      const wasMoved = drag.moved;
      const pressedItem = drag.pressedItem;

      drag.active = false;
      drag.pointerId = -1;
      drag.pressedItem = null;

      if (!wasMoved && pressedItem) {
        triggerItem(pressedItem);
      }
    };

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', handleWindowPointerUp);
    window.addEventListener('pointercancel', handleWindowPointerUp);
    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerUp);
      window.removeEventListener('pointercancel', handleWindowPointerUp);
    };
  }, []);

  const handleContainerPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragRef.current.active = true;
    dragRef.current.moved = false;
    dragRef.current.pointerId = e.pointerId;
    dragRef.current.startX = e.clientX;
    dragRef.current.startY = e.clientY;
    dragRef.current.lastX = e.clientX;
    dragRef.current.lastY = e.clientY;
    dragRef.current.vx = 0;
    dragRef.current.vy = 0;
    dragRef.current.pressedItem = null;
  };

  const activeCaption = hoveredItem || null;

  const containerSizeClass = isHero
    ? 'h-[56dvh] min-h-[380px] max-h-[460px] sm:min-h-[390px] md:h-[56dvh] md:min-h-[440px] md:max-h-[490px]'
    : 'h-[54dvh] min-h-[368px] max-h-[440px] sm:min-h-[380px] md:h-[calc(100dvh-230px)] md:min-h-[420px] md:max-h-[600px]';

  const imgSizeClass = isHero
    ? 'max-w-[72px] max-h-[72px] sm:max-w-[84px] sm:max-h-[84px] md:max-w-[88px] md:max-h-[88px]'
    : 'max-w-[72px] max-h-[72px] sm:max-w-[84px] sm:max-h-[84px] md:max-w-[92px] md:max-h-[92px]';

  return (
    <div className="w-full isolate z-0 flex flex-col items-center select-none pt-0 sm:pt-4 pb-1">
      <style>{`
        @keyframes wfCaptionRise {
          0% { opacity: 0; transform: translate3d(0, 6px, 0); }
          100% { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        .wf-caption-rise {
          animation: wfCaptionRise 220ms ease-out both;
        }
        @keyframes wfShadowBreathe {
          0%, 100% { transform: scaleX(1); opacity: 0.72; }
          50% { transform: scaleX(0.92); opacity: 0.54; }
        }
        .wf-sphere-shadow {
          background: radial-gradient(ellipse at center, rgba(0, 0, 83, 0.40) 0%, rgba(0, 0, 83, 0.05) 45%, transparent 74%);
          filter: blur(8px);
          animation: wfShadowBreathe 5.5s ease-in-out infinite;
        }
        [data-theme='dark'] .wf-sphere-shadow {
          background: radial-gradient(ellipse at center, rgba(0, 0, 0, 0.55) 0%, rgba(0, 0, 0, 0.2) 48%, transparent 74%);
          filter: blur(10px);
        }
      `}</style>

      <div
        ref={containerRef}
        className={`relative w-full ${containerSizeClass} flex items-center justify-center touch-none cursor-grab active:cursor-grabbing overflow-visible`}
        onPointerDown={handleContainerPointerDown}
        onMouseLeave={() => setHoveredItem(null)}
      >
        {visibleItems.map((item, idx) => {
          const imgSrc = getAssetUrl ? getAssetUrl(item.src) : item.src;
          return (
            <button
              key={item.id}
              ref={(el) => {
                itemRefs.current[idx] = el;
              }}
              type="button"
              onMouseEnter={() => setHoveredItem(item)}
              onMouseLeave={() => setHoveredItem(null)}
              onPointerDown={(e) => {
                dragRef.current.active = true;
                dragRef.current.moved = false;
                dragRef.current.pointerId = e.pointerId;
                dragRef.current.startX = e.clientX;
                dragRef.current.startY = e.clientY;
                dragRef.current.lastX = e.clientX;
                dragRef.current.lastY = e.clientY;
                dragRef.current.vx = 0;
                dragRef.current.vy = 0;
                dragRef.current.pressedItem = item;
              }}
              onClick={(e) => {
                e.stopPropagation();
                if (dragRef.current.moved) return;
                triggerItem(item);
              }}
              className="absolute top-1/2 left-1/2 p-0 bg-transparent border-0 cursor-pointer focus:outline-none will-change-transform"
              style={{
                transform: 'translate3d(-50%, -50%, 0)',
                opacity: 0,
              }}
            >
              <img
                src={imgSrc}
                alt={item.title || ''}
                draggable={false}
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
                onError={() =>
                  setBrokenIds((prev) =>
                    prev[item.id] ? prev : { ...prev, [item.id]: true }
                  )
                }
                className={`${imgSizeClass} w-auto h-auto object-contain block shadow-[0_8px_24px_rgba(0,0,40,0.12)] select-none pointer-events-none`}
              />
            </button>
          );
        })}
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none mx-auto -mt-2 mb-1 h-4 w-40 sm:w-52 md:w-60 rounded-full wf-sphere-shadow"
      />

      <div className="min-h-[44px] mt-1 sm:mt-2 pb-[env(safe-area-inset-bottom)] flex flex-col items-center justify-center text-center px-4">
        {activeCaption ? (
          <div key={activeCaption.id} className="wf-caption-rise">
            <p
              className="font-serif text-sm leading-snug"
              style={{ color: 'var(--wf-text)' }}
            >
              {activeCaption.title}
            </p>
            {activeCaption.subtitle && (
              <p
                className="text-[11px] mt-0.5 leading-snug"
                style={{ color: 'var(--wf-text-muted)' }}
              >
                {activeCaption.subtitle}
              </p>
            )}
          </div>
        ) : (
          <p
            className="text-[10px] tracking-[0.26em] uppercase"
            style={{ color: 'var(--wf-text-subtle)' }}
          >
            drag to rotate
          </p>
        )}
      </div>
    </div>
  );
};

export default WorksSphere;
