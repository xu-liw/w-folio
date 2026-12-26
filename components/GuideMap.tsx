import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BegoniaIcon } from './Icons';

export interface GuideMapItem {
  id: string;
  entry: any;
  title: string;
  meta: string;
  category: 'food' | 'places' | 'journal';
  rating: number;
  coverSrc: string;
  hasRealCover: boolean;
  lat: number;
  lng: number;
}

interface GuideMapProps {
  items: GuideMapItem[];
  onSelectEntry: (entry: any) => void;
}

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

const ESRI_GRAY_BASE =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}';
const ESRI_GRAY_REF =
  'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}';
const TILE_ATTRIBUTION = 'Tiles &copy; Esri &mdash; Esri, DeLorme, NAVTEQ';

let leafletPromise: Promise<any> | null = null;

const loadLeaflet = (): Promise<any> => {
  if (typeof window === 'undefined') return Promise.reject(new Error('No window'));
  if ((window as any).L) return Promise.resolve((window as any).L);
  if (leafletPromise) return leafletPromise;

  leafletPromise = new Promise((resolve, reject) => {
    if (!document.querySelector(`link[href="${LEAFLET_CSS}"]`)) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = LEAFLET_CSS;
      document.head.appendChild(link);
    }

    const existingScript = document.querySelector(
      `script[src="${LEAFLET_JS}"]`
    ) as HTMLScriptElement | null;
    if (existingScript) {
      existingScript.addEventListener('load', () => resolve((window as any).L));
      existingScript.addEventListener('error', reject);
      return;
    }

    const script = document.createElement('script');
    script.src = LEAFLET_JS;
    script.async = true;
    script.onload = () => resolve((window as any).L);
    script.onerror = reject;
    document.body.appendChild(script);
  });

  return leafletPromise;
};

const readTheme = (): 'light' | 'dark' => {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
};

export const GuideMap: React.FC<GuideMapProps> = ({ items, onSelectEntry }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<any>(null);
  const markersLayerRef = useRef<any>(null);
  const userMarkerRef = useRef<any>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const [leafletReady, setLeafletReady] = useState<boolean>(false);
  const [loadError, setLoadError] = useState<boolean>(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(readTheme);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [failedCovers, setFailedCovers] = useState<Record<string, boolean>>({});
  const [locating, setLocating] = useState<boolean>(false);
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [notice, setNotice] = useState<string>('');

  const activeItem = useMemo(
    () => items.find((item) => item.id === activeId) || null,
    [items, activeId]
  );

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice('');
      noticeTimerRef.current = null;
    }, 2600);
  }, []);

  const fitAllMarkers = useCallback(
    (animate = true) => {
      const map = mapRef.current;
      if (!map || items.length === 0) return;
      if (items.length === 1) {
        map.setView([items[0].lat, items[0].lng], 13, { animate });
        return;
      }
      const bounds: Array<[number, number]> = items.map((i) => [i.lat, i.lng]);
      map.fitBounds(bounds, {
        padding: [42, 42],
        maxZoom: 14,
        animate,
      });
    },
    [items]
  );

  const handleLocate = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!navigator.geolocation) {
      showNotice('此瀏覽器不支援定位功能');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setUserCoords(next);
        setActiveId(null);
        setLocating(false);
        map.flyTo([next.lat, next.lng], 13, { duration: 1.0 });
      },
      (err) => {
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          showNotice('請開啟瀏覽器定位權限');
        } else {
          showNotice('無法取得目前位置');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  }, [showNotice]);

  useEffect(() => {
    if (activeId && !items.some((i) => i.id === activeId)) {
      setActiveId(null);
    }
  }, [items, activeId]);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setTheme(readTheme());
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    loadLeaflet()
      .then((L) => {
        if (cancelled || !containerRef.current || mapRef.current) return;

        const map = L.map(containerRef.current, {
          center: [24.8, 121.5],
          zoom: 5,
          zoomControl: false,
          scrollWheelZoom: true,
          attributionControl: true,
        });

        L.control.zoom({ position: 'topright' }).addTo(map);

        L.tileLayer(ESRI_GRAY_BASE, {
          attribution: TILE_ATTRIBUTION,
          maxZoom: 16,
        }).addTo(map);

        L.tileLayer(ESRI_GRAY_REF, {
          maxZoom: 16,
        }).addTo(map);

        map.on('click', () => {
          setActiveId(null);
        });

        markersLayerRef.current = L.layerGroup().addTo(map);
        mapRef.current = map;
        setLeafletReady(true);

        window.setTimeout(() => {
          map.invalidateSize();
        }, 120);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      });

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        markersLayerRef.current = null;
        userMarkerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const L = (window as any).L;
    if (!leafletReady || !L || !mapRef.current || !markersLayerRef.current) return;

    const layer = markersLayerRef.current;
    layer.clearLayers();

    if (items.length === 0) return;

    items.forEach((item) => {
      const isActive = item.id === activeId;
      const pinColor =
        item.category === 'food'
          ? theme === 'dark'
            ? '#f3f2ed'
            : '#000053'
          : '#C5A059';

      const ringColor = theme === 'dark' ? '#000046' : '#f8f8f6';
      const size = isActive ? 16 : 11;

      const icon = L.divIcon({
        className: 'wf-map-pin-wrapper',
        html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:9999px;background:${pinColor};border:2px solid ${ringColor};box-shadow:0 2px 8px rgba(0,0,0,${isActive ? '0.35' : '0.22'});transition:transform 200ms ease;"></span>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker([item.lat, item.lng], { icon });
      marker.on('click', (e: any) => {
        L.DomEvent.stopPropagation(e);
        setActiveId(item.id);
      });
      marker.addTo(layer);
    });

    if (!activeId) {
      fitAllMarkers(true);
    }
  }, [items, activeId, theme, leafletReady, fitAllMarkers]);

  useEffect(() => {
    const L = (window as any).L;
    if (!leafletReady || !L || !mapRef.current) return;

    if (userMarkerRef.current) {
      mapRef.current.removeLayer(userMarkerRef.current);
      userMarkerRef.current = null;
    }

    if (!userCoords) return;

    const userIcon = L.divIcon({
      className: 'wf-map-pin-wrapper',
      html: `<span class="wf-user-dot-wrap"><span class="wf-user-dot-pulse"></span><span class="wf-user-dot-core"></span></span>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14],
    });

    userMarkerRef.current = L.marker([userCoords.lat, userCoords.lng], {
      icon: userIcon,
      interactive: false,
      zIndexOffset: 1000,
    }).addTo(mapRef.current);
  }, [userCoords, leafletReady]);

  if (loadError) {
    return (
      <div
        className="w-full h-[60dvh] min-h-[380px] flex items-center justify-center border text-xs tracking-[0.14em] uppercase"
        style={{ borderColor: 'var(--wf-border)', color: 'var(--wf-text-subtle)' }}
      >
        map unavailable
      </div>
    );
  }

  return (
    <div
      className="relative w-full h-[64dvh] min-h-[420px] max-h-[680px] overflow-hidden border"
      style={{ borderColor: 'var(--wf-border)', backgroundColor: 'var(--wf-surface)' }}
    >
      <style>{`
        .wf-map-pin-wrapper {
          background: transparent;
          border: 0;
        }
        .wf-guide-map-root .leaflet-container {
          font-family: inherit;
          background: var(--wf-surface);
        }
        .wf-guide-map-root .leaflet-tile-pane {
          transition: filter 280ms ease;
        }
        .wf-guide-map-root.is-dark .leaflet-tile-pane {
          filter: invert(0.92) hue-rotate(180deg) brightness(0.86) contrast(1.06);
        }
        .wf-guide-map-root .leaflet-control-zoom {
          border: 1px solid var(--wf-border) !important;
          box-shadow: none !important;
          border-radius: 0 !important;
          margin: 12px !important;
        }
        .wf-guide-map-root .leaflet-control-zoom a {
          background: var(--wf-header-bg) !important;
          color: var(--wf-text) !important;
          border-bottom-color: var(--wf-border) !important;
          backdrop-filter: blur(8px);
          border-radius: 0 !important;
          width: 30px !important;
          height: 30px !important;
          line-height: 30px !important;
          font-size: 15px !important;
        }
        .wf-guide-map-root .leaflet-control-attribution {
          background: var(--wf-header-bg) !important;
          color: var(--wf-text-subtle) !important;
          font-size: 9px !important;
          padding: 1px 6px !important;
        }
        .wf-guide-map-root .leaflet-control-attribution a {
          color: var(--wf-text-muted) !important;
        }
        .wf-user-dot-wrap {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: center;
          width: 28px;
          height: 28px;
        }
        .wf-user-dot-pulse {
          position: absolute;
          width: 26px;
          height: 26px;
          border-radius: 9999px;
          background: rgba(37, 99, 235, 0.28);
          animation: wfUserPulse 2s ease-out infinite;
        }
        .wf-user-dot-core {
          position: relative;
          width: 12px;
          height: 12px;
          border-radius: 9999px;
          background: #2563eb;
          border: 2px solid #ffffff;
          box-shadow: 0 2px 6px rgba(37, 99, 235, 0.45);
        }
        @keyframes wfUserPulse {
          0% {
            transform: scale(0.5);
            opacity: 0.9;
          }
          100% {
            transform: scale(1.25);
            opacity: 0;
          }
        }
        @keyframes wfMapCardIn {
          from {
            opacity: 0;
            transform: translate3d(0, 10px, 0);
          }
          to {
            opacity: 1;
            transform: translate3d(0, 0, 0);
          }
        }
        .wf-map-card-in {
          animation: wfMapCardIn 240ms cubic-bezier(0.22, 1, 0.36, 1) both;
        }
      `}</style>

      <div
        ref={containerRef}
        className={`wf-guide-map-root w-full h-full z-0 ${theme === 'dark' ? 'is-dark' : ''}`}
      />

      {!leafletReady && (
        <div
          className="absolute inset-0 flex items-center justify-center text-[11px] tracking-[0.2em] uppercase"
          style={{ color: 'var(--wf-text-subtle)', backgroundColor: 'var(--wf-bg)' }}
        >
          loading map...
        </div>
      )}

      <div
        className="pointer-events-none absolute top-3 left-3 z-[400] flex items-center gap-3 px-2.5 py-1.5 backdrop-blur-md border text-[10px] tracking-[0.08em]"
        style={{
          backgroundColor: 'var(--wf-header-bg)',
          borderColor: 'var(--wf-border)',
          color: 'var(--wf-text-muted)',
        }}
      >
        <span className="inline-flex items-center gap-1.5">
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: theme === 'dark' ? '#f3f2ed' : '#000053' }}
          />
          food
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: '#C5A059' }} />
          places / journal
        </span>
      </div>

      <div
        className="absolute top-[84px] right-3 z-[400] flex flex-col border backdrop-blur-md"
        style={{
          backgroundColor: 'var(--wf-header-bg)',
          borderColor: 'var(--wf-border)',
        }}
      >
        <button
          type="button"
          onClick={handleLocate}
          disabled={locating}
          aria-label="定位目前位置"
          title="定位目前位置"
          className="w-[30px] h-[30px] flex items-center justify-center border-b hover:opacity-70 focus:outline-none disabled:opacity-50"
          style={{ color: userCoords ? '#2563eb' : 'var(--wf-text)', borderColor: 'var(--wf-border)' }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.7}
            stroke="currentColor"
            className={`w-4 h-4 ${locating ? 'animate-pulse' : ''}`}
          >
            <circle cx="12" cy="12" r="7" />
            <circle cx="12" cy="12" r="2" fill="currentColor" stroke="none" />
            <path strokeLinecap="round" d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          </svg>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveId(null);
            fitAllMarkers(true);
          }}
          aria-label="回到全部點位"
          title="回到全部點位"
          className="w-[30px] h-[30px] flex items-center justify-center hover:opacity-70 focus:outline-none"
          style={{ color: 'var(--wf-text)' }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.7}
            stroke="currentColor"
            className="w-4 h-4"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
          </svg>
        </button>
      </div>

      {notice && (
        <div
          className="wf-map-card-in pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-[450] px-3 py-1.5 border backdrop-blur-md text-[11px] tracking-[0.06em] whitespace-nowrap"
          style={{
            backgroundColor: 'var(--wf-header-bg)',
            borderColor: 'var(--wf-border-strong)',
            color: 'var(--wf-text)',
          }}
        >
          {notice}
        </div>
      )}

      {activeItem && (
        <div className="wf-map-card-in absolute bottom-3 left-3 right-3 sm:left-4 sm:right-auto sm:w-[340px] z-[400]">
          <button
            type="button"
            onClick={() => onSelectEntry(activeItem.entry)}
            className="w-full flex items-center gap-3 p-2.5 text-left border backdrop-blur-md transition-opacity hover:opacity-90 focus:outline-none"
            style={{
              backgroundColor: 'var(--wf-header-bg)',
              borderColor: 'var(--wf-border-strong)',
            }}
          >
            <div
              className="w-20 aspect-[4/3] shrink-0 overflow-hidden"
              style={{ backgroundColor: 'var(--wf-surface)' }}
            >
              {activeItem.hasRealCover && !failedCovers[activeItem.coverSrc] ? (
                <img
                  src={activeItem.coverSrc}
                  alt={activeItem.title}
                  onError={() =>
                    setFailedCovers((prev) =>
                      prev[activeItem.coverSrc] ? prev : { ...prev, [activeItem.coverSrc]: true }
                    )
                  }
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-[#000053] to-[#111168] flex items-center justify-center">
                  <span className="text-[7px] tracking-[0.14em] uppercase text-white/75 text-center px-1">
                    COMING SOON
                  </span>
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <p
                className="font-serif text-sm truncate leading-snug"
                style={{ color: 'var(--wf-text)' }}
              >
                {activeItem.title}
              </p>
              <div className="flex items-center justify-between gap-2 mt-1">
                <span
                  className="text-[11px] truncate"
                  style={{ color: 'var(--wf-text-subtle)' }}
                >
                  {activeItem.meta}
                </span>
                {activeItem.rating > 0 && (
                  <span className="inline-flex items-center gap-0.5 shrink-0">
                    {Array.from({ length: activeItem.rating }).map((_, i) => (
                      <BegoniaIcon key={i} className="w-2.5 h-2.5 text-[#C5A059]" />
                    ))}
                  </span>
                )}
              </div>
              <span
                className="inline-block mt-1.5 text-[10px] tracking-[0.14em] uppercase"
                style={{ color: 'var(--wf-text-muted)' }}
              >
                open →
              </span>
            </div>
          </button>
        </div>
      )}
    </div>
  );
};

export default GuideMap;
