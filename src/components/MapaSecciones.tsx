import React, { useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Crosshair } from 'lucide-react';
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

function BotonCentrarMapa() {
  const map = useMap();

  const regresarAlCentro = (e: React.MouseEvent) => {
    e.stopPropagation();
    map.flyTo(
      [ORION_CONFIG.territorio.centroLat, ORION_CONFIG.territorio.centroLng], 
      ORION_CONFIG.territorio.zoomInicial, 
      { duration: 1.5 }
    );
  };

  return (
    <div style={{ position: 'absolute', bottom: '20px', left: '20px', zIndex: 1000 }}>
      <button 
        onClick={regresarAlCentro} 
        style={{ 
          background: '#1E293B', border: '2px solid #00D4FF', borderRadius: '50%', 
          width: '48px', height: '48px', display: 'flex', justifyContent: 'center', 
          alignItems: 'center', cursor: 'pointer', 
          boxShadow: '0 4px 12px rgba(0,0,0,0.4)', 
          transition: 'all 0.2s' 
        }}
        title="Centrar en el territorio"
      >
        <Crosshair size={24} color="#00D4FF" />
      </button>
    </div>
  );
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
    
    // 🚀 COLORES NEÓN (Cyberpunk / War Room)
    let color = '#475569'; 
    let fillOpacity = 0.4;

    if (info) {
      // Verde Menta Neón, Amarillo Oro, Rojo Carmesí
      if (info.riesgo === 'alto') color = '#FF0055'; 
      else if (info.riesgo === 'medio') color = '#FFB800'; 
      else if (info.riesgo === 'bajo') color = '#00FF9D'; 

      const intensidad = 0.4 + Math.min(Math.max(info.pct, 0), 70) / 150;
      const atenuada = filtroRiesgo !== 'todos' && info.riesgo !== filtroRiesgo;
      fillOpacity = atenuada ? 0.1 : intensidad;
    }

    const oculta = filtroRiesgo !== 'todos' && (!info || info.riesgo !== filtroRiesgo);

    return {
      fillColor: color,
      weight: oculta ? 0.5 : 2, 
      opacity: oculta ? 0.2 : 1,
      color: oculta ? '#1E293B' : '#FFFFFF', // Borde blanco brillante para las activas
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
        // Efecto Hover: Borde blanco puro y relleno casi sólido
        l.setStyle({ weight: 3, color: '#FFFFFF', fillOpacity: 0.9 });
        l.bringToFront();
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
          <div style="margin-bottom: 10px;"><b>Riesgo:</b> <span style="color: ${info.riesgo === 'alto' ? '#FF0055' : info.riesgo === 'medio' ? '#FFB800' : '#00FF9D'}; font-weight: bold;">
            ${info.riesgo.toUpperCase()}
          </span></div>
          <div style="display: flex; flex-direction: column; gap: 6px;">
            <a href="/app/secciones?seccion=${seccionNum}" 
              style="text-align: center; padding: 8px; background: #00D4FF; color: #0A1628; border-radius: 6px; text-decoration: none; font-weight: bold; font-size: 12px;">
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
        /* 🚀 EL TRUCO MÁGICO: Filtro solo para el mapa base (OpenStreetMap) */
        .mapa-oscuro {
          filter: invert(100%) hue-rotate(180deg) brightness(95%) contrast(90%);
        }
        /* Efecto de brillo (Glow) para los polígonos */
        .leaflet-interactive {
          filter: drop-shadow(0px 0px 4px rgba(255, 255, 255, 0.3));
        }
      `}</style>

      <MapContainer 
        center={[ORION_CONFIG.territorio.centroLat, ORION_CONFIG.territorio.centroLng]} 
        zoom={ORION_CONFIG.territorio.zoomInicial}
        zoomControl={false}
        style={{ height: '100%', width: '100%', background: '#0B1120' }} // Fondo ultra oscuro
      >
        {/* 🚀 Usamos OpenStreetMap normal, pero le aplicamos la clase 'mapa-oscuro' */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          className="mapa-oscuro" // <--- Aquí está la magia
        />
        
        <GeoJSON 
          key={geoJsonKey}
          data={geoData as any}
          style={(feature) => getEstiloSeccion(feature?.properties.seccion)}
          onEachFeature={onEachSeccion}
        />

        <BotonCentrarMapa />
      </MapContainer>

      {/* Leyenda de colores actualizada con los Neones */}
      <div style={{
        position: 'absolute', bottom: '20px', right: '20px',
        background: 'rgba(15, 23, 42, 0.85)', backdropFilter: 'blur(8px)',
        padding: '12px 15px', borderRadius: '12px', boxShadow: '0 8px 20px rgba(0,0,0,0.5)',
        fontSize: '11px', zIndex: 1000, minWidth: '185px', color: 'white',
        border: '1px solid #334155'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <span style={{ fontWeight: '900', color: '#00D4FF', fontSize: '12px', letterSpacing: '0.5px' }}>ESTADO ELECTORAL</span>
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
          { key: 'bajo' as const, label: 'Segura', rango: `≥${umbralSegura}%`, color: '#00FF9D' },
          { key: 'medio' as const, label: 'Disputa', rango: `${umbralRiesgo}-${umbralSegura - 1}%`, color: '#FFB800' },
          { key: 'alto' as const, label: 'Riesgo', rango: `<${umbralRiesgo}%`, color: '#FF0055' },
        ].map((item) => {
          const activo = filtroRiesgo === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setFiltroRiesgo(activo ? 'todos' : item.key)}
              style={{
                width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                gap: '8px', marginBottom: '4px', padding: '6px 8px', borderRadius: '6px',
                border: activo ? `1px solid ${item.color}` : '1px solid transparent',
                background: activo ? `${item.color}22` : 'transparent',
                color: 'white', cursor: 'pointer', fontSize: '11px', textAlign: 'left',
                transition: 'all 0.2s'
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ display: 'inline-block', width: '10px', height: '10px', background: item.color, borderRadius: '50%', boxShadow: `0 0 8px ${item.color}` }} />
                <span><b>{item.label}</b> <span style={{ color: '#94A3B8' }}>({item.rango})</span></span>
              </span>
              <strong style={{ color: item.color, fontSize: '13px', textShadow: `0 0 5px ${item.color}80` }}>{conteo[item.key]}</strong>
            </button>
          );
        })}
      </div>

    </div>
  );
};

export default MapaSecciones;
