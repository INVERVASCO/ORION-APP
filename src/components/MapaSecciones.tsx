import React, { useState } from 'react';
import { MapContainer, TileLayer, GeoJSON, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Crosshair } from 'lucide-react'; // 🚀 Importamos el ícono del botón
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

// 🚀 COMPONENTE: Botón flotante para regresar al centro del mapa
function BotonCentrarMapa() {
  const map = useMap();

  const regresarAlCentro = (e: React.MouseEvent) => {
    e.stopPropagation();
    // Vuela hacia las coordenadas configuradas (Tula) con zoom 12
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
    let color = '#475569';
    let fillOpacity = 0.3; // Un poco más visible por defecto

    if (info) {
      if (info.riesgo === 'alto') color = '#F43F5E';
      else if (info.riesgo === 'medio') color = '#F59E0B';
      else if (info.riesgo === 'bajo') color = '#10B981';

      const intensidad = 0.4 + Math.min(Math.max(info.pct, 0), 70) / 140;
      const atenuada = filtroRiesgo !== 'todos' && info.riesgo !== filtroRiesgo;
      fillOpacity = atenuada ? 0.1 : intensidad;
    }

    const oculta = filtroRiesgo !== 'todos' && (!info || info.riesgo !== filtroRiesgo);

    return {
      fillColor: color,
      weight: oculta ? 1 : 2, // Líneas un poco más gruesas para resaltar
      opacity: oculta ? 0.3 : 1,
      color: '#0F172A', // Borde oscuro para contrastar con el mapa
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
        l.setStyle({ weight: 3, color: '#00D4FF', fillOpacity: 0.9 });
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
          <div style="margin-bottom: 10px;"><b>Riesgo:</b> <span style="color: ${info.riesgo === 'alto' ? '#EF4444' : info.riesgo === 'medio' ? '#F59E0B' : '#10B981'}; font-weight: bold;">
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
      
      {/* 🚀 ELIMINAMOS EL FILTRO INVERT (Porque ahora usamos un mapa oscuro nativo) */}
      
      <MapContainer 
        center={[ORION_CONFIG.territorio.centroLat, ORION_CONFIG.territorio.centroLng]} 
        zoom={ORION_CONFIG.territorio.zoomInicial}
        zoomControl={false} // 🚀 Quitamos los botones + y - de arriba a la izquierda
        style={{ height: '100%', width: '100%', background: '#0F172A' }}
      >
        {/* 🚀 MAPA OSCURO NATIVO (CartoDB Dark Matter) */}
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        
        <GeoJSON 
          key={geoJsonKey}
          data={geoData as any}
          style={(feature) => getEstiloSeccion(feature?.properties.seccion)}
          onEachFeature={onEachSeccion}
        />

        {/* 🚀 AÑADIMOS EL BOTÓN DE RECENTRADO */}
        <BotonCentrarMapa />
      </MapContainer>

      {/* Leyenda (Se mantiene igual, solo ajusté un poco el diseño para que se vea como un panel de cristal) */}
      <div style={{
        position: 'absolute', bottom: '20px', right: '20px',
        background: 'rgba(15, 23, 42, 0.85)', backdropFilter: 'blur(8px)', // Efecto cristal
        padding: '12px 15px',
        borderRadius: '12px', boxShadow: '0 8px 20px rgba(0,0,0,0.5)',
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
                gap: '8px', marginBottom: '4px', padding: '6px 8px', borderRadius: '6px',
                border: activo ? `1px solid ${item.color}` : '1px solid transparent',
                background: activo ? `${item.color}22` : 'transparent', // Fondo sutil del color
                color: 'white', cursor: 'pointer', fontSize: '11px', textAlign: 'left',
                transition: 'all 0.2s'
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ display: 'inline-block', width: '10px', height: '10px', background: item.color, borderRadius: '50%', boxShadow: `0 0 8px ${item.color}` }} />
                <span><b>{item.label}</b> <span style={{ color: '#94A3B8' }}>({item.rango})</span></span>
              </span>
              <strong style={{ color: item.color, fontSize: '13px' }}>{conteo[item.key]}</strong>
            </button>
          );
        })}
      </div>

    </div>
  );
};

export default MapaSecciones;
