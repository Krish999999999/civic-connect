import { useEffect, useRef } from 'react';
import L from 'leaflet';

const TILE_URL =
  import.meta.env.VITE_MAP_TILE_URL || 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

const DEFAULT_CENTER = [30.2672, -97.7431];

const MARKER_COLORS = {
  Critical: '#E11D48',
  High: '#EA580C',
  Medium: '#2563EB',
  Low: '#14B8A6',
  Resolved: '#10B981',
  Closed: '#059669',
  Rejected: '#64748B',
  Business: '#142B4A',
};

function createPinIcon(color = '#2563EB', size = 16) {
  return L.divIcon({
    className: 'custom-civic-pin',
    html: `<span style="display:block;width:${size}px;height:${size}px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 2px 8px rgba(15,33,56,0.35);"></span>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

export function MapPicker({ latitude, longitude, onChange, height = '260px' }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const lat = Number.isFinite(Number(latitude)) && latitude !== '' && latitude != null ? Number(latitude) : DEFAULT_CENTER[0];
    const lng = Number.isFinite(Number(longitude)) && longitude !== '' && longitude != null ? Number(longitude) : DEFAULT_CENTER[1];

    const map = L.map(containerRef.current).setView([lat, lng], 13);
    L.tileLayer(TILE_URL, {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker([lat, lng], {
      icon: createPinIcon('#2563EB', 20),
      draggable: true,
    }).addTo(map);

    marker.on('dragend', () => {
      const pos = marker.getLatLng();
      onChange?.(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
    });

    map.on('click', (e) => {
      marker.setLatLng(e.latlng);
      onChange?.(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
    });

    mapRef.current = map;
    markerRef.current = marker;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!mapRef.current || !markerRef.current) return;
    const lat = Number(latitude);
    const lng = Number(longitude);
    if (Number.isFinite(lat) && Number.isFinite(lng) && latitude !== '' && longitude !== '') {
      const current = markerRef.current.getLatLng();
      if (Math.abs(current.lat - lat) > 0.0001 || Math.abs(current.lng - lng) > 0.0001) {
        markerRef.current.setLatLng([lat, lng]);
        mapRef.current.setView([lat, lng], Math.max(mapRef.current.getZoom(), 14));
      }
    }
  }, [latitude, longitude]);

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className="w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
    />
  );
}

export function IssueMap({
  points = [],
  height = '380px',
  mode = 'complaints',
  onMarkerClick,
  zoom = 12,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current).setView(DEFAULT_CENTER, zoom);
    L.tileLayer(TILE_URL, {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    layerRef.current = L.layerGroup().addTo(map);

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, [zoom]);

  useEffect(() => {
    if (!mapRef.current || !layerRef.current) return;
    layerRef.current.clearLayers();

    const valid = points.filter(
      (p) => p.latitude != null && p.longitude != null && Number.isFinite(Number(p.latitude)) && Number.isFinite(Number(p.longitude))
    );

    if (!valid.length) return;

    const bounds = [];
    valid.forEach((p) => {
      const lat = Number(p.latitude);
      const lng = Number(p.longitude);
      bounds.push([lat, lng]);

      let color = MARKER_COLORS.Medium;
      if (mode === 'business') {
        color = MARKER_COLORS.Business;
      } else if (['Resolved', 'Closed'].includes(p.status)) {
        color = MARKER_COLORS.Resolved;
      } else if (p.status === 'Rejected') {
        color = MARKER_COLORS.Rejected;
      } else {
        color = MARKER_COLORS[p.priority] || MARKER_COLORS.Medium;
      }

      const marker = L.marker([lat, lng], {
        icon: createPinIcon(color, mode === 'business' ? 18 : 15),
      });

      if (mode === 'business') {
        marker.bindPopup(
          `<div style="min-width:180px;font-family:Inter,sans-serif;">
            <strong style="color:#142B4A;font-size:13px;">${escapeHtml(p.business_name || '')}</strong>
            <div style="color:#64748b;font-size:11px;margin-top:2px;">${escapeHtml(p.category || '')}</div>
            <div style="color:#475569;font-size:11px;margin-top:4px;">${escapeHtml(p.address || '')}</div>
          </div>`
        );
      } else {
        marker.bindPopup(
          `<div style="min-width:190px;font-family:Inter,sans-serif;">
            <div style="font-size:10px;font-weight:700;color:#2563EB;letter-spacing:.03em;">${escapeHtml(p.tracking_id || '')}</div>
            <strong style="color:#142B4A;font-size:13px;display:block;margin-top:2px;">${escapeHtml(p.title || '')}</strong>
            <div style="color:#475569;font-size:11px;margin-top:4px;">${escapeHtml(p.category_name || '')}</div>
            <div style="margin-top:5px;display:flex;gap:6px;font-size:10px;font-weight:600;">
              <span style="padding:2px 6px;border-radius:999px;background:#f1f5f9;color:#334155;">${escapeHtml(p.status || '')}</span>
              <span style="padding:2px 6px;border-radius:999px;background:#eff6ff;color:#1d4ed8;">${escapeHtml(p.priority || '')}</span>
            </div>
            <div style="color:#64748b;font-size:11px;margin-top:4px;">${escapeHtml(p.address || '')}</div>
          </div>`
        );
      }

      if (onMarkerClick) {
        marker.on('click', () => onMarkerClick(p));
      }
      marker.addTo(layerRef.current);
    });

    if (bounds.length === 1) {
      mapRef.current.setView(bounds[0], 15);
    } else if (bounds.length > 1) {
      mapRef.current.fitBounds(bounds, { padding: [32, 32], maxZoom: 15 });
    }
  }, [points, mode, onMarkerClick]);

  return (
    <div className="w-full">
      <div
        ref={containerRef}
        style={{ height }}
        className="w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
      />
      {mode === 'complaints' && (
        <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-600">
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-rose-600" /> Critical</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-orange-600" /> High</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#2563EB]" /> Medium</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[#14B8A6]" /> Low</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Resolved / Closed</span>
        </div>
      )}
    </div>
  );
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
