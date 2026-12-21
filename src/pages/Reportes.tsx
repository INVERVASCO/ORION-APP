import { useEffect, useState } from 'react';
import { Loader2, BarChart3, Users, Vote, UserCheck, PieChart, Activity } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart as RePieChart, Pie, Cell, LineChart, Line
} from 'recharts';
import { supabase } from '../lib/supabaseClient';

interface DataBarrio { barrio: string; personas: number; }
interface DataVoto { name: string; value: number; color: string; }
interface DataSeccion { seccion: string; cubiertas: number; sinCubrir: number; }
interface DataActivismo { barrio: string; presidentes: number; secretarios: number; vocales: number; }
interface DataTiempo { fecha: string; capturas: number; }

const COLORES_PREFERENCIA: Record<string, string> = {
  'unidos x tula': '#0284C7',
  'unidos por tula': '#0284C7',
  'morena': '#9F2241',
  'pan': '#1D4ED8',
  'pri': '#DC2626',
  'pvem': '#15803D',
  'partido verde': '#15803D',
  'pt': '#B91C1C',
  'partido del trabajo': '#B91C1C',
  'mc': '#EA580C',
  'mov. ciudadano': '#EA580C',
  'movimiento ciudadano': '#EA580C',
  'prd': '#CA8A04',
  'indeciso': '#7C3AED',
  'independiente': '#0D9488',
  'otro': '#475569',
  'otro / no definido': '#475569',
  'sin definir': '#475569',
};

const PALETA_RESPALDO = [
  '#0284C7', '#16A34A', '#D97706', '#9333EA',
  '#E11D48', '#0D9488', '#4F46E5', '#65A30D',
];

function obtenerColorPreferencia(nombre: string, colorExistente: string | undefined, index: number): string {
  const limpio = typeof colorExistente === 'string' ? colorExistente.trim() : '';
  const esNegro = limpio === '' || ['#000', '#000000', 'black', 'rgb(0,0,0)', 'rgb(0, 0, 0)'].includes(limpio.toLowerCase());
  if (!esNegro && /^#[0-9A-Fa-f]{3,8}$/.test(limpio)) {
    return limpio;
  }
  const clave = (nombre || '').trim().toLowerCase();
  if (COLORES_PREFERENCIA[clave]) {
    return COLORES_PREFERENCIA[clave];
  }
  return PALETA_RESPALDO[index % PALETA_RESPALDO.length];
}

export default function Reportes() {
  const [loading, setLoading] = useState(true);
  const [personasPorBarrio, setPersonasPorBarrio] = useState<DataBarrio[]>([]);
  const [preferenciaVoto, setPreferenciaVoto] = useState<DataVoto[]>([]);
  const [casillasPorSeccion, setCasillasPorSeccion] = useState<DataSeccion[]>([]);
  const [activismoPorBarrio, setActivismoPorBarrio] = useState<DataActivismo[]>([]);
  const [capturasTiempo, setCapturasTiempo] = useState<DataTiempo[]>([]);
  
  const [stats, setStats] = useState({
    totalPersonas: 0, totalCasillas: 0, casillasCubiertas: 0, totalActivismo: 0, barriosConGente: 0,
  });

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [{ data, error }, { data: dashData }, { data: campData }] = await Promise.all([
          supabase.rpc('obtener_resumen_reportes'),
          supabase.rpc('obtener_metricas_dashboard'),
          supabase.rpc('obtener_metricas_campana'),
        ]);
        if (error) throw error;
        if (data) {
          const topBarriosList: DataBarrio[] = Array.isArray(data.topBarrios) ? data.topBarrios : [];
          const actBarriosList: DataActivismo[] = Array.isArray(data.activismoBarrios) ? data.activismoBarrios : [];
          setPersonasPorBarrio(topBarriosList);
          const preferenciasConColor = Array.isArray(data.preferencias)
            ? data.preferencias.map((item: any, idx: number) => ({
                name: item?.name || 'Sin especificar',
                value: Number(item?.value) || 0,
                color: obtenerColorPreferencia(item?.name || '', item?.color, idx),
              }))
            : [];
          setPreferenciaVoto(preferenciasConColor);
          setActivismoPorBarrio(actBarriosList);
          setCapturasTiempo(Array.isArray(data.capturasTiempo) ? data.capturasTiempo : []);

          const sumActivistas = actBarriosList.reduce(
            (s, a) => s + (Number(a.presidentes) || 0) + (Number(a.secretarios) || 0) + (Number(a.vocales) || 0),
            0
          );
          const sumPersonasPref = preferenciasConColor.reduce((s: number, p: DataVoto) => s + (Number(p.value) || 0), 0);
          setStats({
            totalPersonas: Number(dashData?.totalPersonas ?? campData?.total_personas ?? sumPersonasPref) || 0,
            totalCasillas: Number(dashData?.totalCasillas) || 0,
            casillasCubiertas: Number(dashData?.casillasCubiertas) || 0,
            totalActivismo: Number(campData?.total_activistas ?? sumActivistas) || 0,
            barriosConGente: Number(dashData?.barriosConActivismo ?? topBarriosList.length) || 0,
          });
        }
      } catch (err) {
        console.error("Error cargando reportes:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return <div style={{ display: 'flex', justifyContent: 'center', padding: '50px', gap: '10px', color: '#00A651' }}><Loader2 size={32} className="animate-spin" /> Cargando reportes...</div>;
  }

  const pctCasillas = stats.totalCasillas > 0 ? Math.round((stats.casillasCubiertas / stats.totalCasillas) * 100) : 0;

  return (
    <div>
      <h1 className="header-title">Reportes y Análisis de Inteligencia</h1>
      <p style={{ marginBottom: '25px', color: '#666', fontSize: '14px' }}>
        Visualización estratégica de la operación territorial.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '12px', marginBottom: '30px' }}>
        <div className="card" style={{ padding: '18px', textAlign: 'center', borderTop: '4px solid #00A651', borderLeft: 'none' }}>
          <Users size={24} color="#00A651" style={{ marginBottom: '6px' }} />
          <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#00A651' }}>{stats.totalPersonas}</div>
          <div style={{ fontSize: '12px', color: '#666', fontWeight: 'bold' }}>Personas capturadas</div>
        </div>
        <div className="card" style={{ padding: '18px', textAlign: 'center', borderTop: '4px solid #0066CC', borderLeft: 'none' }}>
          <Vote size={24} color="#0066CC" style={{ marginBottom: '6px' }} />
          <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#0066CC' }}>{pctCasillas}%</div>
          <div style={{ fontSize: '12px', color: '#666', fontWeight: 'bold' }}>Casillas cubiertas</div>
        </div>
        <div className="card" style={{ padding: '18px', textAlign: 'center', borderTop: '4px solid #F9A825', borderLeft: 'none' }}>
          <UserCheck size={24} color="#F9A825" style={{ marginBottom: '6px' }} />
          <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#F9A825' }}>{stats.totalActivismo}</div>
          <div style={{ fontSize: '12px', color: '#666', fontWeight: 'bold' }}>Activistas totales</div>
        </div>
        <div className="card" style={{ padding: '18px', textAlign: 'center', borderTop: '4px solid #4CAF50', borderLeft: 'none' }}>
          <BarChart3 size={24} color="#4CAF50" style={{ marginBottom: '6px' }} />
          <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#4CAF50' }}>{stats.barriosConGente}</div>
          <div style={{ fontSize: '12px', color: '#666', fontWeight: 'bold' }}>Barrios con capturas</div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '25px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
          <BarChart3 size={22} color="#00A651" />
          <h3 style={{ color: '#00A651', fontSize: '16px', margin: 0 }}>Top 10 Barrios con Más Personas Capturadas</h3>
        </div>
        {personasPorBarrio.length === 0 ? <p style={{ color: '#999', textAlign: 'center', padding: '30px' }}>Aún no hay datos suficientes.</p> : (
          <ResponsiveContainer width="100%" height={Math.max(250, personasPorBarrio.length * 40)}>
            <BarChart data={personasPorBarrio} layout="vertical" margin={{ left: 20, right: 30, top: 10, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EEE" />
              <XAxis type="number" stroke="#666" />
              <YAxis dataKey="barrio" type="category" width={120} stroke="#666" tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E0E0E0' }} />
              <Bar dataKey="personas" fill="#00A651" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '20px', marginBottom: '25px' }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
            <PieChart size={22} color="#00A651" />
            <h3 style={{ color: '#00A651', fontSize: '16px', margin: 0 }}>Inteligencia de Votante (Preferencias)</h3>
          </div>
          {preferenciaVoto.length === 0 ? <p style={{ color: '#999', textAlign: 'center', padding: '30px' }}>Aún no hay datos suficientes.</p> : (() => {
            const totalPreferencias = preferenciaVoto.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
            return (
              <>
                <ResponsiveContainer width="100%" height={240}>
                  <RePieChart margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
                    <Pie
                      data={preferenciaVoto}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={86}
                      paddingAngle={3}
                      stroke="#FFFFFF"
                      strokeWidth={2}
                      label={false}
                      labelLine={false}
                    >
                      {preferenciaVoto.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={obtenerColorPreferencia(entry.name, entry.color, index)} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ borderRadius: '8px', border: '1px solid #E0E0E0' }}
                      formatter={(val: any, name: any) => {
                        const num = Number(val) || 0;
                        const pct = totalPreferencias > 0 ? Math.round((num / totalPreferencias) * 100) : 0;
                        return [`${num} personas (${pct}%)`, String(name || '')];
                      }}
                    />
                    <Legend
                      wrapperStyle={{ fontSize: '12px' }}
                      formatter={(value: any, entry: any) => {
                        const val = Number(entry?.payload?.value) || 0;
                        const pct = totalPreferencias > 0 ? Math.round((val / totalPreferencias) * 100) : 0;
                        return `${String(value || '')}: ${val} (${pct}%)`;
                      }}
                    />
                  </RePieChart>
                </ResponsiveContainer>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #F1F5F9' }}>
                  {preferenciaVoto.map((entry, index) => {
                    const color = obtenerColorPreferencia(entry.name, entry.color, index);
                    const pct = totalPreferencias > 0 ? Math.round((entry.value / totalPreferencias) * 100) : 0;
                    return (
                      <div key={`${entry.name}-${index}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '5px 10px', borderRadius: '6px', background: '#F8FAFC', border: '1px solid #E2E8F0', fontSize: '12px', color: '#0F172A' }}>
                        <span aria-hidden="true" style={{ width: '10px', height: '10px', borderRadius: '3px', background: color, flexShrink: 0 }} />
                        <strong>{entry.name}:</strong>
                        <span>{entry.value} ({pct}%)</span>
                      </div>
                    );
                  })}
                </div>
              </>
            );
          })()}
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
            <Vote size={22} color="#00A651" />
            <h3 style={{ color: '#00A651', fontSize: '16px', margin: 0 }}>Casillas Cubiertas por Sección</h3>
          </div>
          {casillasPorSeccion.length === 0 ? <p style={{ color: '#999', textAlign: 'center', padding: '30px' }}>Aún no hay datos suficientes.</p> : (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={casillasPorSeccion} margin={{ top: 10, right: 10, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEE" />
                <XAxis dataKey="seccion" stroke="#666" tick={{ fontSize: 11 }} />
                <YAxis stroke="#666" />
                <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E0E0E0' }} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="cubiertas" stackId="a" fill="#00A651" name="Cubiertas" />
                <Bar dataKey="sinCubrir" stackId="a" fill="#EF5350" name="Sin cubrir" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: '25px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
          <UserCheck size={22} color="#0066CC" />
          <h3 style={{ color: '#0066CC', fontSize: '16px', margin: 0 }}>Top 10 Barrios con Estructura de Activismo</h3>
        </div>
        {activismoPorBarrio.length === 0 ? <p style={{ color: '#999', textAlign: 'center', padding: '30px' }}>Aún no hay estructura de activismo capturada.</p> : (
          <ResponsiveContainer width="100%" height={Math.max(280, activismoPorBarrio.length * 40)}>
            <BarChart data={activismoPorBarrio} layout="vertical" margin={{ left: 20, right: 30, top: 10, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EEE" />
              <XAxis type="number" stroke="#666" />
              <YAxis dataKey="barrio" type="category" width={120} stroke="#666" tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E0E0E0' }} />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="presidentes" stackId="a" fill="#0066CC" name="Presidentes" />
              <Bar dataKey="secretarios" stackId="a" fill="#42A5F5" name="Secretarios" />
              <Bar dataKey="vocales" stackId="a" fill="#90CAF9" name="Vocales" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '15px' }}>
          <Activity size={22} color="#00A651" />
          <h3 style={{ color: '#00A651', fontSize: '16px', margin: 0 }}>Tendencia de Capturas (Últimos 30 días)</h3>
        </div>
        {capturasTiempo.length === 0 ? <p style={{ color: '#999', textAlign: 'center', padding: '30px' }}>Aún no hay datos suficientes.</p> : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={capturasTiempo} margin={{ top: 10, right: 20, left: 0, bottom: 10 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EEE" />
              <XAxis dataKey="fecha" stroke="#666" tick={{ fontSize: 10 }} interval={2} />
              <YAxis stroke="#666" />
              <Tooltip contentStyle={{ borderRadius: '8px', border: '1px solid #E0E0E0' }} />
              <Line type="monotone" dataKey="capturas" stroke="#00A651" strokeWidth={3} dot={{ fill: '#00A651', r: 4 }} activeDot={{ r: 7, fill: '#0066CC' }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
