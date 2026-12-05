import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import { useAppPreferences } from '../../context/AppPreferencesContext';
import { t } from '../../i18n';
import { cn } from '../../lib/utils';

export interface GeoMapPoint {
  id: string | number;
  title: string;
  subtitle: string;
  badge?: string;
  latitude: number;
  longitude: number;
  tone?: 'hq' | 'indigo' | 'emerald' | 'amber' | 'rose';
  onSelect?: () => void;
}

const TONE_HEX: Record<NonNullable<GeoMapPoint['tone']>, string> = {
  hq: '#4F46E5',
  indigo: '#6366F1',
  emerald: '#10B981',
  amber: '#F59E0B',
  rose: '#F43F5E',
};

const OSM_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '© OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'osm-tiles',
      type: 'raster',
      source: 'osm',
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

export function SupplyChainMap({
  origin,
  points,
  zoom = 7.4,
  heightClass = 'h-[340px]',
}: {
  origin: { title: string; subtitle: string; latitude: number; longitude: number };
  points: GeoMapPoint[];
  zoom?: number;
  heightClass?: string;
}) {
  const { theme, lang } = useAppPreferences();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: OSM_STYLE,
      center: [origin.longitude, origin.latitude],
      zoom,
      attributionControl: { compact: true },
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    mapRef.current = map;

    const markers: maplibregl.Marker[] = [];

    map.on('load', () => {
      map.resize();
      // Draw corridor lines from HQ to each partner / buyer
      const features = points.map((pt) => ({
        type: 'Feature' as const,
        properties: { title: pt.title },
        geometry: {
          type: 'LineString' as const,
          coordinates: [
            [origin.longitude, origin.latitude],
            [pt.longitude, pt.latitude],
          ],
        },
      }));

      map.addSource('corridors', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features,
        },
      });

      map.addLayer({
        id: 'corridor-lines',
        type: 'line',
        source: 'corridors',
        paint: {
          'line-color': '#4f46e5',
          'line-width': 2.5,
          'line-dasharray': [2, 2],
          'line-opacity': 0.8,
        },
      });

      // Fit bounds nicely if there are multiple points
      if (points.length > 0) {
        const bounds = new maplibregl.LngLatBounds();
        bounds.extend([origin.longitude, origin.latitude]);
        points.forEach((pt) => bounds.extend([pt.longitude, pt.latitude]));
        map.fitBounds(bounds, { padding: 54, maxZoom: 9.2, duration: 500 });
      }
    });

    // HQ Marker
    const hqEl = document.createElement('div');
    hqEl.className = 'relative flex items-center justify-center cursor-pointer';
    hqEl.innerHTML = `
      <span style="position:absolute;width:28px;height:28px;border-radius:9999px;background:#4F46E5;opacity:0.28;animation:ping 2s cubic-bezier(0,0,0.2,1) infinite;"></span>
      <span style="position:relative;width:15px;height:15px;border-radius:9999px;background:#4F46E5;border:2.5px solid #ffffff;box-shadow:0 2px 8px rgba(79,70,229,0.5);"></span>
    `;
    const hqPopup = new maplibregl.Popup({ offset: 14 }).setHTML(
      `<div style="font-size:12px;font-weight:700;">${origin.title}</div><div style="font-size:11px;opacity:0.75;">${origin.subtitle}</div>`
    );
    markers.push(
      new maplibregl.Marker({ element: hqEl })
        .setLngLat([origin.longitude, origin.latitude])
        .setPopup(hqPopup)
        .addTo(map)
    );

    // Partner / Buyer Markers
    points.forEach((pt) => {
      const hex = TONE_HEX[pt.tone || 'emerald'];
      const el = document.createElement('div');
      el.style.width = '14px';
      el.style.height = '14px';
      el.style.borderRadius = '9999px';
      el.style.background = hex;
      el.style.border = '2.5px solid #ffffff';
      el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.3)';
      el.style.cursor = 'pointer';

      const popupNode = document.createElement('div');
      popupNode.innerHTML = `
        <div style="font-size:12px;font-weight:700;margin-bottom:2px;">${pt.title}</div>
        <div style="font-size:11px;opacity:0.8;margin-bottom:${pt.badge ? '6px' : '0'};">${pt.subtitle}</div>
        ${
          pt.badge
            ? `<span style="display:inline-block;padding:2px 7px;border-radius:999px;background:${hex}22;color:${hex};font-size:10px;font-weight:700;">${pt.badge}</span>`
            : ''
        }
      `;
      if (pt.onSelect) {
        popupNode.style.cursor = 'pointer';
        popupNode.addEventListener('click', pt.onSelect);
      }

      const popup = new maplibregl.Popup({ offset: 12 }).setDOMContent(popupNode);
      markers.push(
        new maplibregl.Marker({ element: el })
          .setLngLat([pt.longitude, pt.latitude])
          .setPopup(popup)
          .addTo(map)
      );
    });

    return () => {
      markers.forEach((m) => m.remove());
      map.remove();
    };
  }, [theme, origin.latitude, origin.longitude, JSON.stringify(points.map((p) => p.id))]);

  return (
    <div
      className={cn(
        'relative w-full overflow-hidden rounded-2xl border border-slate-200/90 shadow-xs dark:border-slate-800',
        theme === 'dark' &&
          '[&_.maplibregl-canvas]:invert [&_.maplibregl-canvas]:hue-rotate-180 [&_.maplibregl-canvas]:brightness-95 [&_.maplibregl-canvas]:contrast-90',
        heightClass
      )}
    >
      <div ref={containerRef} className="h-full w-full" />
      <div className="pointer-events-none absolute left-3 bottom-3 flex items-center gap-3 rounded-xl bg-white/90 px-3 py-1.5 text-[11px] font-medium text-slate-700 shadow-sm backdrop-blur-xs border border-slate-200/80 dark:bg-slate-900/90 dark:text-slate-200 dark:border-slate-800">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
          {t(lang, 'mapLegendHq')}
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
          {t(lang, 'mapLegendCorridor')}
        </span>
      </div>
    </div>
  );
}
