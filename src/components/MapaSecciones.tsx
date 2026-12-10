import React, { useState } from 'react';
import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { ORION_CONFIG } from '../lib/config';

import geoData from '../assets/secciones_tula.json';

interface MapaSeccionesProps {
  datos: Record<number, { pct: number, riesgo: 'alto' | 'medio' | 'bajo' }>;
}

interface GeoFeature {
  properties: {
    seccion: number;
    [key: string]: any;
  };
  [key: string]: any;
}

const MapaSecciones: React.FC<MapaSeccionesProps> = ({ datos }) => {
   const [filtroRiesgo, setFiltroRiesgo] = useState<'todos' | 'bajo' | 'medio' | 'alto'>('todos');

  const conteo = { bajo: 0, medio: 0, alto: 0 };
  Object.values(datos).forEach((d) => {
    conteo[d.riesgo] += 1;
  });

  const geoJsonKey = `${JSON.stringify(datos)}-${filtroRiesgo}`;

  const getEstiloSeccion = (seccion: number): L.PathOptions => {
    const seccionNum = Number(seccion);
    const info = datos[seccionNum];
    let color = '#475569';
    let fillOpacity = 0.25;

    if (info) {
      if (info.riesgo === 'alto') color = '#F43F5E';
      else if (info.riesgo === 'medio') color = '#F59E0B';
      else if (info.riesgo === 'bajo') color = '#10B981';

      const intensidad = 0.35 + Math.min(Math.max(info.pct, 0), 70) / 140;
      const atenuada = filtroRiesgo !== 'todos' && info.riesgo !== filtroRiesgo;
      fillOpacity = atenuada ? 0.07 : intensidad;
    }

    const oculta = filtroRiesgo !== 'todos' && (!info || info.riesgo !== filtroRiesgo);

    return {
      fillColor: color,
      weight: oculta ? 0.5 : 1.5,
      opacity: oculta ? 0.25 : 0.9,
      color: '#1E293B',
      dashArray: oculta ? '3' : undefined,
      fillOpacity,
    };
  };

  const onEachSeccion = (feature: GeoFeature, layer: L.Layer) => {
    const seccionNum = Number(feature.properties.seccion);
    const info = datos[seccionNum];
    const estiloBase = getEstiloSeccion(seccionNum);

    layer.on({
      mouseover: (e: L.LeafletMouseEvent) => {
        const l = e.target as L.Path;
        l.setStyle({ weight: 2.5, color: '#00D4FF', fillOpacity: 0.9 });
      },
      mouseout: (e: L.LeafletMouseEvent) => {
        const l = e.target as L.Path;
        l.setStyle(estiloBase);
      }
    });

    layer.bindPopup(`
      <div style="font-family: sans-serif; font-size: 14px; min-width: 200px;">
        <strong style="color: #00D4FF; font-size: 16px;">Sección ${seccionNum}</strong><br/>
        <hr style="margin: 6px 0; border: 0; border-top: 1px solid #eee;" />
        ${info ? `
          <div style="margin-bottom: 4px;"><b>Proyección:</b> ${info.pct.toFixed(1)}%</div>
          <div style="margin-bottom: 10px;"><b>Riesgo:</b> <span style="color: ${info.riesgo === 'alto' ? '#EF4444' : info.riesgo === 'medio' ? '#F59E0B' : '#10B981'}; font-weight: bold;">
            ${info.riesgo.toUpperCase()}
          </span></div>
          <div style="display: flex; flex-direction: column; gap: 6px;">
            <a href="/app/secciones?seccion=${seccionNum}" 
              style="text-align: center; padding: 6px; background: #00D4FF; color: #0A1628; border-radius: 4px; text-decoration: none; font-weight: bold; font-size: 11px;">
              Ver Detalle Completo →
            </a>
          </div>
        ` : '<i style="color: #999;">Sin datos calculados</i>'}
      </div>
    `);
  };

  const umbralSegura = ORION_CONFIG.electoral.umbralSegura;
  const umbralRiesgo = ORION_CONFIG.electoral.umbralRiesgo;


  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: '12px', overflow: 'hidden' }}>
      <style>{`
        .leaflet-layer { filter: invert(100%) hue-rotate(180deg) brightness(95%) contrast(90%); }
        .leaflet-marker-icon, .leaflet-popup { filter: invert(0%) hue-rotate(0deg) brightness(100%) contrast(100%) !important; }
      `}</style>

      <MapContainer 
       center={[ORION_CONFIG.territorio.centroLat, ORION_CONFIG.territorio.centroLng]} 
        zoom={ORION_CONFIG.territorio.zoomInicial}
        style={{ height: '100%', width: '100%', background: '#0F172A' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <GeoJSON 
          key={geoJsonKey}
          data={geoData as any} // El JSON es un any nativo, esto es seguro
          style={(feature) => getEstiloSeccion(feature?.properties.seccion)}
          onEachFeature={onEachSeccion}
        />
      </MapContainer>

      <div style={{
        position: 'absolute', bottom: '15px', right: '15px',
        background: 'rgba(15, 23, 42, 0.92)', padding: '10px 12px',
        borderRadius: '10px', boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
        fontSize: '11px', zIndex: 1000, minWidth: '175px', color: 'white',
        border: '1px solid #334155'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
          <span style={{ fontWeight: 'bold', color: '#00D4FF', fontSize: '12px' }}>🗳️ Estado Electoral</span>
          {filtroRiesgo !== 'todos' && (
            <button
              type="button"
              onClick={() => setFiltroRiesgo('todos')}
              style={{ background: 'none', border: 'none', color: '#94A3B8', fontSize: '10px', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
            >
              Ver todas
            </button>
          )}
        </div>

        {[
          { key: 'bajo' as const, label: 'Segura', rango: `≥${umbralSegura}%`, color: '#10B981' },
          { key: 'medio' as const, label: 'Disputa', rango: `${umbralRiesgo}-${umbralSegura - 1}%`, color: '#F59E0B' },
          { key: 'alto' as const, label: 'Riesgo', rango: `<${umbralRiesgo}%`, color: '#F43F5E' },
        ].map((item) => {
          const activo = filtroRiesgo === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setFiltroRiesgo(activo ? 'todos' : item.key)}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                gap: '8px', marginBottom: '4px', padding: '5px 6px', borderRadius: '6px',
                border: activo ? `1px solid ${item.color}` : '1px solid transparent',
                background: activo ? 'rgba(255,255,255,0.1)' : 'transparent',
                color: 'white', cursor: 'pointer', fontSize: '11px', textAlign: 'left',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ display: 'inline-block', width: '11px', height: '11px', background: item.color, borderRadius: '3px' }} />
                <span><b>{item.label}</b> ({item.rango})</span>
              </span>
              <strong style={{ color: item.color }}>{conteo[item.key]}</strong>
            </button>
          );
        })}
      </div>

    </div>
  );
};

export default MapaSecciones;
