'use client';

import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { PotholeRecord } from '@/lib/bangladesh-data';
import { formatCompactCount, type DistrictClusterSummary } from '@/lib/bump-bill';

interface PotholeMapCanvasProps {
  clusters: DistrictClusterSummary[];
  potholes: PotholeRecord[];
  selectedPotholeId: string | null;
  satellite: boolean;
  pickingLocation: boolean;
  pickedCoords: { lat: number; lng: number } | null;
  flyTarget: { lat: number; lng: number; zoom: number; nonce: number } | null;
  onZoomChange: (zoom: number) => void;
  onClusterClick: (cluster: DistrictClusterSummary) => void;
  onPotholeClick: (pothole: PotholeRecord) => void;
  onPickCoords: (coords: { lat: number; lng: number }) => void;
}

const BD_CENTER: [number, number] = [23.685, 90.3563];
const DEFAULT_ZOOM = 7;
const CLUSTER_ZOOM_THRESHOLD = 10;

const SEVERITY_COLOR: Record<string, string> = {
  severe: '#9333ea',
  major: '#ef4444',
  minor: '#f59e0b',
  stale: '#71717a',
  fixed: '#22c55e',
};

const NATIONAL_HUB_DISTRICTS = new Set([
  'Dhaka',
  'Chattogram',
  'Sylhet',
  'Khulna',
  'Rajshahi',
  'Rangpur',
  'Barishal',
  'Mymensingh',
  'Cumilla',
  'Bogura',
  "Cox's Bazar",
  'Dinajpur',
  'Jashore',
  'Tangail',
  'Noakhali',
  'Faridpur',
]);

function buildDonutClusterSvg(cluster: DistrictClusterSummary): string {
  const total = Math.max(1, cluster.severeCount + cluster.majorCount + cluster.minorCount);
  const size = cluster.totalPotholes >= 10000 ? 54 : cluster.totalPotholes >= 3000 ? 48 : 42;
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2 - 4;
  const circ = 2 * Math.PI * r;

  const severeLen = (cluster.severeCount / total) * circ;
  const majorLen = (cluster.majorCount / total) * circ;
  const minorLen = Math.max(0, circ - severeLen - majorLen);

  const label = formatCompactCount(cluster.totalPotholes);
  const fontSize = size >= 50 ? 12.5 : 11;

  return `
    <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" style="display:block;overflow:visible;cursor:pointer;filter:drop-shadow(0 3px 8px rgba(0,0,0,0.55));">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#141417" />
      <g transform="rotate(-90 ${cx} ${cy})">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#9333ea" stroke-width="4.5" stroke-dasharray="${severeLen.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="0" />
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#ef4444" stroke-width="4.5" stroke-dasharray="${majorLen.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-severeLen).toFixed(2)}" />
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#f59e0b" stroke-width="4.5" stroke-dasharray="${minorLen.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-(severeLen + majorLen)).toFixed(2)}" />
      </g>
      <text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" fill="#ffffff" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-weight="700" font-size="${fontSize}">${label}</text>
    </svg>
  `;
}

export default function PotholeMapCanvas({
  clusters,
  potholes,
  selectedPotholeId,
  satellite,
  pickingLocation,
  pickedCoords,
  flyTarget,
  onZoomChange,
  onClusterClick,
  onPotholeClick,
  onPickCoords,
}: PotholeMapCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const clusterLayerRef = useRef<L.LayerGroup | null>(null);
  const spotLayerRef = useRef<L.LayerGroup | null>(null);
  const pickMarkerRef = useRef<L.CircleMarker | null>(null);
  const zoomRef = useRef<number>(DEFAULT_ZOOM);

  const callbacksRef = useRef({
    onZoomChange,
    onClusterClick,
    onPotholeClick,
    onPickCoords,
    pickingLocation,
  });

  useEffect(() => {
    callbacksRef.current = {
      onZoomChange,
      onClusterClick,
      onPotholeClick,
      onPickCoords,
      pickingLocation,
    };
  }, [onZoomChange, onClusterClick, onPotholeClick, onPickCoords, pickingLocation]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: BD_CENTER,
      zoom: DEFAULT_ZOOM,
      minZoom: 6,
      maxZoom: 18,
      zoomControl: false,
      preferCanvas: true,
    });

    L.control.zoom({ position: 'topleft' }).addTo(map);

    const streetLayer = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
      {
        attribution: 'Basemap © Esri | Data: Dear Gormint BD riders',
        maxZoom: 18,
      }
    );
    streetLayer.addTo(map);
    tileLayerRef.current = streetLayer;

    clusterLayerRef.current = L.layerGroup().addTo(map);
    spotLayerRef.current = L.layerGroup().addTo(map);

    map.on('zoomend', () => {
      const z = map.getZoom();
      zoomRef.current = z;
      callbacksRef.current.onZoomChange(z);
    });

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (callbacksRef.current.pickingLocation) {
        callbacksRef.current.onPickCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
      }
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      clusterLayerRef.current = null;
      spotLayerRef.current = null;
      pickMarkerRef.current = null;
    };
  }, []);

  // Switch Esri Street vs Satellite tiles
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const url = satellite
      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
      : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';

    const nextLayer = L.tileLayer(url, {
      attribution: satellite
        ? 'Imagery © Esri | Data: Dear Gormint BD riders'
        : 'Basemap © Esri | Data: Dear Gormint BD riders',
      maxZoom: 18,
    });
    nextLayer.addTo(map);
    tileLayerRef.current = nextLayer;
  }, [satellite]);

  // Fly to selected city / district / GPS location
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !flyTarget) return;
    map.flyTo([flyTarget.lat, flyTarget.lng], flyTarget.zoom, {
      duration: 0.75,
    });
  }, [flyTarget]);

  // Update cursor during location-pick mode
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.style.cursor = pickingLocation ? 'crosshair' : '';
  }, [pickingLocation]);

  // Render picked pin marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (pickMarkerRef.current) {
      map.removeLayer(pickMarkerRef.current);
      pickMarkerRef.current = null;
    }

    if (pickedCoords) {
      pickMarkerRef.current = L.circleMarker([pickedCoords.lat, pickedCoords.lng], {
        radius: 10,
        color: '#ffffff',
        weight: 3,
        fillColor: '#f59e0b',
        fillOpacity: 0.95,
      }).addTo(map);
    }
  }, [pickedCoords]);

  // Render national donut clusters vs zoomed-in individual pothole markers
  useEffect(() => {
    const map = mapRef.current;
    const clusterLayer = clusterLayerRef.current;
    const spotLayer = spotLayerRef.current;
    if (!map || !clusterLayer || !spotLayer) return;

    const renderMarkers = () => {
      const z = map.getZoom();
      clusterLayer.clearLayers();
      spotLayer.clearLayers();

      if (z < CLUSTER_ZOOM_THRESHOLD) {
        // Show well-spaced regional hubs at country zoom, all districts when zoomed in
        const visibleClusters =
          z <= 7 && clusters.length > 16
            ? clusters.filter((c) => NATIONAL_HUB_DISTRICTS.has(c.district))
            : clusters;
        for (const c of visibleClusters) {
          const size = c.totalPotholes >= 10000 ? 54 : c.totalPotholes >= 3000 ? 48 : 42;
          const icon = L.divIcon({
            className: 'dgbd-cluster-icon',
            html: buildDonutClusterSvg(c),
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
          });
          const marker = L.marker([c.lat, c.lng], {
            icon,
            title: `${c.district}: ${c.totalPotholes} potholes`,
          });
          marker.on('click', () => {
            callbacksRef.current.onClusterClick(c);
          });
          marker.addTo(clusterLayer);
        }
      } else {
        for (const spot of potholes) {
          const color =
            spot.status === 'fixed'
              ? SEVERITY_COLOR.fixed
              : spot.status === 'stale'
                ? SEVERITY_COLOR.stale
                : SEVERITY_COLOR[spot.severity] || SEVERITY_COLOR.major;

          const isSelected = spot.id === selectedPotholeId;
          const radius = Math.min(18, Math.max(7, 6 + Math.sqrt(spot.hitCount) * 1.1));

          const circle = L.circleMarker([spot.lat, spot.lng], {
            radius: isSelected ? radius + 3 : radius,
            color: isSelected ? '#f59e0b' : '#ffffff',
            weight: isSelected ? 3 : 1.75,
            fillColor: color,
            fillOpacity: spot.status === 'fixed' ? 0.85 : 0.9,
          });

          circle.bindTooltip(
            `${spot.severity.toUpperCase()} · ${spot.roadName} (${spot.hitCount}×)`,
            { direction: 'top', offset: [0, -6] }
          );

          circle.on('click', () => {
            callbacksRef.current.onPotholeClick(spot);
          });
          circle.addTo(spotLayer);
        }
      }
    };

    renderMarkers();
    map.on('zoomend', renderMarkers);
    return () => {
      map.off('zoomend', renderMarkers);
    };
  }, [clusters, potholes, selectedPotholeId]);

  return (
    <div
      ref={containerRef}
      data-testid="bangladesh-pothole-map"
      aria-label="Map of reported potholes in Bangladesh"
      className="h-full w-full bg-[#1a1c20]"
    />
  );
}
