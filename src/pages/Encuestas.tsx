import { useEffect, useRef, useState } from 'react';
import { 
  Search, Trash2, Plus, X, Loader2, AlertTriangle, 
  Mic, Phone, MessageSquare, MapPin, Brain, ChevronLeft, ChevronRight, RefreshCw
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient';
import Toast from '../components/Toast';
import { obtenerUbicacion, calcularDistanciaMetros, umbralesGeocerca, textoDistancia } from '../lib/geolocalizacion';
import { offlineInsert, useSyncStatus } from '../lib/syncManager';

interface Encuesta {
  id: string; tipo: string; pregunta: string; respuesta: string | null;
  barrio_colonia_id: string | null; created_at: string;
  es_sospechosa?: boolean;
  latitud?: number | null;
  longitud?: number | null;
  barrios_colonias?: { nombre: string; latitud_centro?: number | null; longitud_centro?: number | null; radio_tolerancia_m?: number | null } | null;
}

function textoEstadoEncuesta(e: Encuesta) {
  const centroLat = e.barrios_colonias?.latitud_centro;
  const centroLng = e.barrios_colonias?.longitud_centro;
  if (e.latitud == null || e.longitud == null || centroLat == null || centroLng == null) {
    return e.es_sospechosa ? 'sin centroide para medir la distancia' : 'sin medición de distancia';
  }
  const { radio } = umbralesGeocerca(e.barrios_colonias?.radio_tolerancia_m);
  const distancia = calcularDistanciaMetros(e.latitud, e.longitud, centroLat, centroLng);
  return `${textoDistancia(distancia)} del centro (radio ${radio} m)`;
}

const PREGUNTAS_ADN: Record<string, string[]> = {
  'adn_18_30': ["Si pudieras cambiar UNA SOLA COSA de la ciudad para quedarte a vivir aquí toda tu vida, ¿qué sería?", "¿Qué es lo que más te frustra de cómo te ven los políticos?", "Cuando escuchas a un candidato hablar, ¿qué palabra o frase te hace pensar 'este sí me entiende'?"],
  'adn_31_50': ["¿Cuál es el mayor miedo que tienes sobre el futuro de tus hijos en este municipio?", "¿Qué significa para ti 'progreso'?", "¿Qué te hace sentir abandonado por las autoridades?"],
  'adn_50_mas': ["¿Qué es lo que más extrañas de la ciudad de antes?", "¿Qué te haría sentir respetado por un gobierno?", "¿Cuál es la herencia que más te preocupa dejarle a tu familia?"]
};

export default function Encuestas() {
  const [encuestas, setEncuestas] = useState<Encuesta[]>([]);
  const [barrios, setBarrios] = useState<{ id: string; nombre: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [puedeEliminar, setPuedeEliminar] = useState(false);
  
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const PAGE_SIZE = 50;

  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('');
  
  const [modalAbierto, setModalAbierto] = useState(false);
  const [esModoADN, setEsModoADN] = useState(false);
  const [rangoEdadADN, setRangoEdadADN] = useState<'adn_18_30' | 'adn_31_50' | 'adn_50_mas'>('adn_18_30');
  const [encuestaNueva, setEncuestaNueva] = useState<any | null>(null);
  const [encuestaDetalle, setEncuestaDetalle] = useState<Encuesta | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [erroresCampos, setErroresCampos] = useState<{ pregunta?: boolean; respuesta?: boolean }>({});
  const preguntaRef = useRef<HTMLTextAreaElement | null>(null);
  const respuestaRef = useRef<HTMLTextAreaElement | null>(null);
  
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMensaje, setToastMensaje] = useState('');
  const [confirmModal, setConfirmModal] = useState({ visible: false, id: '', titulo: '' });
  const { syncing, queueSize } = useSyncStatus();
  const prevSyncingRef = useRef(syncing);

  const fetchEncuestas = async () => {
    setLoading(true);
    let query = supabase.from('encuestas').select('*, barrios_colonias(nombre, latitud_centro, longitud_centro, radio_tolerancia_m)', { count: 'exact' });
    
    if (busqueda.trim() !== '') query = query.ilike('pregunta', `%${busqueda}%`);
    if (filtroTipo) query = query.eq('tipo', filtroTipo);

    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    const { data, count, error } = await query.order('created_at', { ascending: false }).range(from, to);
    
    if (!error && data) {
      const procesadas = data.map((e: any) => ({
        ...e, barrios_colonias: Array.isArray(e.barrios_colonias) ? e.barrios_colonias[0] : e.barrios_colonias
      }));
      setEncuestas(procesadas as any);
      if (count !== null) setTotalCount(count);
    }
    setLoading(false);
  };

  useEffect(() => {
    const fetchBarrios = async () => {
      const { data } = await supabase.from('barrios_colonias').select('id, nombre').order('nombre');
      if (data) setBarrios(data);
    };

    const verificarPermisoBorrado = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data: perfil } = await supabase
        .from('perfiles')
        .select('rol')
        .eq('id', user.id)
        .single();
      if (perfil && ['admin', 'director'].includes(perfil.rol)) {
        setPuedeEliminar(true);
      }
    };

    fetchBarrios();
    verificarPermisoBorrado();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => { setPage(0); fetchEncuestas(); }, 500);
    return () => clearTimeout(timer);
  }, [busqueda, filtroTipo]);

  useEffect(() => { fetchEncuestas(); }, [page]);

  useEffect(() => {
    if (prevSyncingRef.current && !syncing && queueSize === 0) {
      fetchEncuestas();
    }
    prevSyncingRef.current = syncing;
  }, [syncing, queueSize]);

  const abrirModal = (modoADN: boolean) => {
    setEsModoADN(modoADN);
    setFormError(null);
    setErroresCampos({});
    if (modoADN) {
      setRangoEdadADN('adn_18_30');
      setEncuestaNueva({ tipo: 'adn_18_30', pregunta: PREGUNTAS_ADN['adn_18_30'][0], respuesta: '', barrio_colonia_id: '' });
    } else {
      setEncuestaNueva({ tipo: 'territorial', pregunta: '', respuesta: '', barrio_colonia_id: '' });
    }
    setModalAbierto(true);
  };

  const handleCambioRangoADN = (rango: 'adn_18_30' | 'adn_31_50' | 'adn_50_mas') => {
    setRangoEdadADN(rango);
    setEncuestaNueva({...encuestaNueva, tipo: rango, pregunta: PREGUNTAS_ADN[rango][0]});
  };

  const handleCrear = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!encuestaNueva) return;

    setFormError(null);
    setErroresCampos({});

    if (!esModoADN && !(encuestaNueva.pregunta || '').trim()) {
      setErroresCampos({ pregunta: true });
      setFormError('Campo obligatorio: escribe la pregunta antes de registrar la respuesta.');
      setTimeout(() => {
        preguntaRef.current?.focus();
        preguntaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 10);
      return;
    }

    if (!(encuestaNueva.respuesta || '').trim()) {
      setErroresCampos({ respuesta: true });
      setFormError('Campo obligatorio: escribe la respuesta del ciudadano antes de registrar.');
      setTimeout(() => {
        respuestaRef.current?.focus();
        respuestaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 10);
      return;
    }
    
    setGuardando(true);
    setToastMensaje('📍 Obteniendo ubicación GPS...'); setToastVisible(true);

    const ubicacion = await obtenerUbicacion();
    if (!ubicacion) {
      setGuardando(false);
      alert('Ubicación Requerida. Por favor, activa los permisos GPS en tu navegador.');
      return;
    }

    let esSospechosa = false;
    let distanciaMetros: number | null = null;
    let radioUsado = 500;
    if (encuestaNueva.barrio_colonia_id) {
      const { data: barrio } = await supabase.from('barrios_colonias').select('latitud_centro, longitud_centro, radio_tolerancia_m').eq('id', encuestaNueva.barrio_colonia_id).single();
      if (barrio?.latitud_centro && barrio?.longitud_centro) {
        const { radio, bloqueo } = umbralesGeocerca(barrio.radio_tolerancia_m);
        radioUsado = radio;
        distanciaMetros = calcularDistanciaMetros(ubicacion.lat, ubicacion.lng, barrio.latitud_centro, barrio.longitud_centro);
        if (distanciaMetros > bloqueo) {
          setGuardando(false);
          setFormError(`GPS a ${textoDistancia(distanciaMetros)} del centro del barrio. El registro se bloquea a partir de ${textoDistancia(bloqueo)} (radio ${radio} m, tope 2 km).`);
          return;
        }
        esSospechosa = distanciaMetros > radio;
      }
    }

    const { data: { user } } = await supabase.auth.getUser();
    if (user?.id) {
      const { data: repetida } = await supabase
        .from('encuestas')
        .select('id')
        .eq('encuestador_id', user.id)
        .eq('latitud', ubicacion.lat)
        .eq('longitud', ubicacion.lng)
        .limit(1);
      if (repetida && repetida.length > 0) {
        setGuardando(false);
        setFormError('Estas coordenadas ya se usaron en otra encuesta tuya. El servidor las rechaza como posible GPS repetido.');
        return;
      }
    }

    const payloadLimpio = {
      tipo: encuestaNueva.tipo, pregunta: encuestaNueva.pregunta, respuesta: encuestaNueva.respuesta || null,
      barrio_colonia_id: encuestaNueva.barrio_colonia_id || null,
      latitud: ubicacion.lat, longitud: ubicacion.lng, precision_gps: ubicacion.precision,
      encuestador_id: user?.id || null, es_sospechosa: esSospechosa, created_at: new Date().toISOString()
    };

    const res = await offlineInsert('encuestas', payloadLimpio);

    if (res.ok) {
      const barrioObj = barrios.find(b => b.id === payloadLimpio.barrio_colonia_id);
      const nuevaOptimista: Encuesta = {
        id: res.id,
        tipo: payloadLimpio.tipo,
        pregunta: payloadLimpio.pregunta,
        respuesta: payloadLimpio.respuesta,
        barrio_colonia_id: payloadLimpio.barrio_colonia_id,
        created_at: payloadLimpio.created_at,
        es_sospechosa: payloadLimpio.es_sospechosa,
        latitud: payloadLimpio.latitud,
        longitud: payloadLimpio.longitud,
        barrios_colonias: barrioObj ? { nombre: barrioObj.nombre } : null,
      };
      const coincideTipo = !filtroTipo || filtroTipo === nuevaOptimista.tipo;
      const coincideBusqueda = !busqueda.trim() || nuevaOptimista.pregunta.toLowerCase().includes(busqueda.trim().toLowerCase());
      if (coincideTipo && coincideBusqueda) {
        if (page !== 0) setPage(0);
        setEncuestas(prev => [nuevaOptimista, ...prev.filter(item => item.id !== res.id)]);
      }
      setTotalCount(prev => prev + 1);
      setModalAbierto(false);
      const avisoDistancia = distanciaMetros === null ? '' : ` Distancia al centro: ${textoDistancia(distanciaMetros)}. Radio del barrio: ${radioUsado} m.`;
      setToastMensaje(res.queued
        ? `📡 Sin señal: encuesta guardada en el dispositivo.${avisoDistancia}`
        : (esSospechosa ? `⚠️ Guardada para revisión.${avisoDistancia}` : `¡Encuesta registrada!${avisoDistancia}`));
      setToastVisible(true);
    }
    setGuardando(false);
  };

  const handleEliminar = async () => {
    if (!puedeEliminar) return;
    const { error } = await supabase.from('encuestas').delete().eq('id', confirmModal.id);
    if (!error) {
      setConfirmModal({ visible: false, id: '', titulo: '' });
      setToastMensaje('Encuesta eliminada'); setToastVisible(true);
      fetchEncuestas();
    }
  };

  const getTipoInfo = (tipo: string) => {
    if (tipo.startsWith('adn_')) return { label: 'ADN Emocional', color: '#9C27B0', icono: <Brain size={16} /> };
    if (tipo === 'telefonica') return { label: 'Telefónica', color: '#2196F3', icono: <Phone size={16} /> };
    if (tipo === 'digital') return { label: 'Digital', color: '#FF9800', icono: <MessageSquare size={16} /> };
    return { label: 'Territorial', color: '#00D4FF', icono: <Mic size={16} /> };
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <div>
      <h1 className="header-title">Encuestas Ciudadanas</h1>
      <p style={{ marginBottom: '20px', color: '#64748B', fontSize: '14px' }}>Total en base de datos: <strong>{totalCount.toLocaleString()}</strong> encuestas.</p>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '20px', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <button onClick={() => abrirModal(false)} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px' }}><Plus size={16} /> Nueva Encuesta</button>
          <button onClick={() => abrirModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', background: '#9C27B0', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}><Brain size={16} /> Nueva ADN 🧬</button>
        </div>
        <button
          type="button"
          onClick={() => fetchEncuestas()}
          disabled={loading}
          style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', background: 'white', color: '#0F172A', border: '1px solid #CBD5E1', padding: '9px 14px', borderRadius: '6px', cursor: loading ? 'not-allowed' : 'pointer', fontWeight: '600' }}
        >
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Actualizar
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', marginBottom: '25px' }}>
        <div style={{ position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
          <input type="text" placeholder="Buscar en toda la base de datos..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} style={{ width: '100%', padding: '11px 11px 11px 40px', borderRadius: '6px', border: '1px solid #E2E8F0', fontSize: '14px', boxSizing: 'border-box' }} />
        </div>
        <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} style={{ padding: '11px', borderRadius: '6px', border: '1px solid #E2E8F0', fontSize: '14px', background: 'white' }}>
          <option value="">Todos los tipos</option>
          <option value="territorial">Territorial</option>
          <option value="telefonica">Telefónica</option>
          <option value="digital">Digital</option>
          <option value="adn_18_30">ADN: 18-30 años</option>
          <option value="adn_31_50">ADN: 31-50 años</option>
          <option value="adn_50_mas">ADN: 50+ años</option>
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '50px', color: '#00D4FF' }}><Loader2 size={32} className="animate-spin" /> Buscando en el servidor...</div>
      ) : encuestas.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}>
          <Mic size={40} color="#00D4FF" style={{ opacity: 0.5, marginBottom: '15px' }} />
          <p style={{ color: '#0F172A', fontSize: '16px', fontWeight: 'bold', marginBottom: '6px' }}>No hay encuestas registradas en tu vista actual.</p>
          <p style={{ color: '#64748B', fontSize: '13px', marginBottom: '18px' }}>
            {busqueda || filtroTipo ? 'Prueba limpiando los filtros de búsqueda.' : 'Aún no se han registrado encuestas para este perfil.'}
          </p>
          {!busqueda && !filtroTipo && (
            <button onClick={() => abrirModal(false)} className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '14px' }}>
              <Plus size={16} /> Nueva Encuesta
            </button>
          )}
        </div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '15px', marginBottom: '20px' }}>
            {encuestas.map(e => {
              const info = getTipoInfo(e.tipo);
              return (
                <div
                  key={e.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setEncuestaDetalle(e)}
                  onKeyDown={(ev) => {
                    if (ev.key === 'Enter' || ev.key === ' ') {
                      ev.preventDefault();
                      setEncuestaDetalle(e);
                    }
                  }}
                  style={{ background: 'white', borderRadius: '10px', padding: '18px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: `4px solid ${e.es_sospechosa ? '#F43F5E' : info.color}`, display: 'flex', flexDirection: 'column', gap: '10px', cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <div style={{ background: `${info.color}20`, color: info.color, padding: '6px 12px', borderRadius: '20px', fontSize: '11px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px' }}>{info.icono} {info.label}</div>
                    {puedeEliminar && (
                      <button
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setConfirmModal({ visible: true, id: e.id, titulo: '¿Eliminar encuesta?' });
                        }}
                        aria-label="Eliminar encuesta"
                        style={{ background: 'none', border: 'none', color: '#F43F5E', cursor: 'pointer', padding: '4px' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <div><div style={{ fontSize: '10px', color: '#94A3B8', fontWeight: 'bold', marginBottom: '4px' }}>PREGUNTA</div><p style={{ margin: 0, fontSize: '14px', color: '#0F172A', fontWeight: '600', lineHeight: '1.4' }}>{e.pregunta}</p></div>
                  {e.respuesta && <div style={{ background: '#F8FAFC', padding: '12px', borderRadius: '8px', borderLeft: `3px solid ${e.es_sospechosa ? '#F43F5E' : info.color}` }}><div style={{ fontSize: '10px', color: '#94A3B8', fontWeight: 'bold', marginBottom: '4px' }}>RESPUESTA</div><p style={{ margin: 0, fontSize: '13px', color: '#475569', lineHeight: '1.5' }}>{e.respuesta}</p></div>}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid #F1F5F9' }}>
                    {e.barrios_colonias?.nombre ? (
                      <div style={{ fontSize: '12px', color: '#64748B', display: 'flex', alignItems: 'center', gap: '6px' }}><MapPin size={12} color={e.es_sospechosa ? '#F43F5E' : '#00D4FF'} /> {e.barrios_colonias.nombre}{e.es_sospechosa ? ' · Sospechosa' : ''}</div>
                    ) : <span />}
                    <span style={{ fontSize: '12px', fontWeight: 'bold', color: info.color, display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      Ver detalle <ChevronRight size={14} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          
          {totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '15px', background: 'white', padding: '15px', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
              <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '8px 16px', background: page === 0 ? '#F0F0F0' : 'white', color: page === 0 ? '#999' : '#00D4FF', border: '1px solid #E2E8F0', borderRadius: '6px', cursor: page === 0 ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}><ChevronLeft size={16} /> Anterior</button>
              <span style={{ fontSize: '14px', color: '#64748B', fontWeight: 'bold' }}>Página {page + 1} de {totalPages}</span>
              <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page === totalPages - 1} style={{ display: 'flex', alignItems: 'center', gap: '5px', padding: '8px 16px', background: page === totalPages - 1 ? '#F0F0F0' : 'white', color: page === totalPages - 1 ? '#999' : '#00D4FF', border: '1px solid #E2E8F0', borderRadius: '6px', cursor: page === totalPages - 1 ? 'not-allowed' : 'pointer', fontWeight: 'bold' }}>Siguiente <ChevronRight size={16} /></button>
            </div>
          )}
        </>
      )}

      {/* 🚀 MODAL DE ENCUESTA (RESTAURADO Y FUNCIONAL) */}
      {modalAbierto && encuestaNueva && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '15px' }}>
          <div style={{ background: 'white', padding: '25px', borderRadius: '12px', width: '100%', maxWidth: '520px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ color: esModoADN ? '#9C27B0' : '#00D4FF', fontSize: '18px', margin: 0 }}>
                {esModoADN ? '🧬 Captura de ADN Emocional' : 'Nueva Encuesta Clásica'}
              </h3>
              <button onClick={() => setModalAbierto(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={22} /></button>
            </div>

            <form onSubmit={handleCrear} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              
              {esModoADN ? (
                <>
                  <div style={{ background: '#F3E5F5', padding: '15px', borderRadius: '8px', borderLeft: '4px solid #9C27B0' }}>
                    <p style={{ margin: 0, fontSize: '13px', color: '#555' }}>
                      <strong>Instrucción:</strong> Pregunta la edad al ciudadano. Selecciona el rango y el sistema te dirá exactamente qué preguntar.
                    </p>
                  </div>
                  <div>
                    <label style={labelStyle}>Rango de Edad *</label>
                    <select value={rangoEdadADN} onChange={(e) => handleCambioRangoADN(e.target.value as any)} style={inputStyle}>
                      <option value="adn_18_30">18 a 30 años (Jóvenes)</option>
                      <option value="adn_31_50">31 a 50 años (Adultos)</option>
                      <option value="adn_50_mas">50+ años (Mayores)</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Pregunta de Oro *</label>
                    <select value={encuestaNueva.pregunta} onChange={(e) => setEncuestaNueva({...encuestaNueva, pregunta: e.target.value})} style={{ ...inputStyle, fontWeight: 'bold', color: '#9C27B0' }}>
                      {PREGUNTAS_ADN[rangoEdadADN].map((p, i) => <option key={i} value={p}>{p}</option>)}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label style={labelStyle}>Tipo de encuesta *</label>
                    <select value={encuestaNueva.tipo} onChange={(e) => setEncuestaNueva({...encuestaNueva, tipo: e.target.value})} style={inputStyle}>
                      <option value="territorial">Territorial</option>
                      <option value="telefonica">Telefónica</option>
                      <option value="digital">Digital</option>
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Pregunta *</label>
                    <textarea
                      ref={preguntaRef}
                      required
                      rows={2}
                      placeholder="Escribe la pregunta..."
                      value={encuestaNueva.pregunta}
                      aria-invalid={erroresCampos.pregunta ? 'true' : 'false'}
                      onChange={(e) => {
                        setEncuestaNueva({...encuestaNueva, pregunta: e.target.value});
                        if (erroresCampos.pregunta) {
                          setErroresCampos(prev => ({ ...prev, pregunta: false }));
                          setFormError(null);
                        }
                      }}
                      style={{
                        ...inputStyle,
                        resize: 'vertical',
                        fontFamily: 'inherit',
                        border: erroresCampos.pregunta ? '2px solid #F43F5E' : inputStyle.border
                      }}
                    />
                    {erroresCampos.pregunta && (
                      <p style={{ margin: '5px 0 0', fontSize: '12px', color: '#E11D48', fontWeight: '600' }}>
                        Este campo es obligatorio. Escribe la pregunta.
                      </p>
                    )}
                  </div>
                </>
              )}

              <div>
                <label style={labelStyle}>Respuesta del Ciudadano *</label>
                <textarea
                  ref={respuestaRef}
                  required
                  rows={3}
                  placeholder="Escribe textualmente lo que respondió..."
                  value={encuestaNueva.respuesta}
                  aria-invalid={erroresCampos.respuesta ? 'true' : 'false'}
                  onChange={(e) => {
                    setEncuestaNueva({...encuestaNueva, respuesta: e.target.value});
                    if (erroresCampos.respuesta) {
                      setErroresCampos(prev => ({ ...prev, respuesta: false }));
                      setFormError(null);
                    }
                  }}
                  style={{
                    ...inputStyle,
                    resize: 'vertical',
                    fontFamily: 'inherit',
                    border: erroresCampos.respuesta ? '2px solid #F43F5E' : inputStyle.border
                  }}
                />
                {erroresCampos.respuesta && (
                  <p style={{ margin: '5px 0 0', fontSize: '12px', color: '#E11D48', fontWeight: '600' }}>
                    Este campo es obligatorio. Escribe la respuesta del ciudadano.
                  </p>
                )}
              </div>

              <div>
                <label style={labelStyle}>Barrio / Colonia</label>
                <select value={encuestaNueva.barrio_colonia_id} onChange={(e) => setEncuestaNueva({...encuestaNueva, barrio_colonia_id: e.target.value})} style={inputStyle}>
                  <option value="">Sin asignar</option>
                  {barrios.map(b => <option key={b.id} value={b.id}>{b.nombre}</option>)}
                </select>
              </div>

              {formError && (
                <div role="alert" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 12px', background: '#FFF1F2', border: '1px solid #FECDD3', borderLeft: '4px solid #F43F5E', borderRadius: '6px', color: '#BE123C', fontSize: '13px', fontWeight: '600' }}>
                  <AlertTriangle size={16} style={{ flexShrink: 0 }} />
                  <span>{formError}</span>
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => { setModalAbierto(false); setFormError(null); setErroresCampos({}); }} style={btnSecundario}>Cancelar</button>
                <button type="submit" className="btn-primary" style={{ flex: 1, background: esModoADN ? '#9C27B0' : undefined, border: 'none' }} disabled={guardando}>
                  {guardando ? <><Loader2 size={16} className="animate-spin" /> Obteniendo GPS...</> : 'Registrar Respuesta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Detalle de Encuesta Existente */}
      {encuestaDetalle && (() => {
        const infoDetalle = getTipoInfo(encuestaDetalle.tipo);
        return (
          <div onClick={() => setEncuestaDetalle(null)} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '15px' }}>
            <div onClick={(ev) => ev.stopPropagation()} style={{ background: 'white', borderRadius: '14px', padding: '24px', width: '100%', maxWidth: '520px', maxHeight: '90vh', overflowY: 'auto', borderTop: `5px solid ${encuestaDetalle.es_sospechosa ? '#F43F5E' : infoDetalle.color}` }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div style={{ background: `${infoDetalle.color}20`, color: infoDetalle.color, padding: '6px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  {infoDetalle.icono} {infoDetalle.label}
                </div>
                <button type="button" onClick={() => setEncuestaDetalle(null)} aria-label="Cerrar detalle de encuesta" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#64748B' }}>
                  <X size={22} />
                </button>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 'bold', marginBottom: '4px' }}>PREGUNTA</div>
                <p style={{ margin: 0, fontSize: '15px', color: '#0F172A', fontWeight: '600', lineHeight: '1.5' }}>{encuestaDetalle.pregunta}</p>
              </div>

              <div style={{ background: '#F8FAFC', padding: '14px', borderRadius: '8px', borderLeft: `3px solid ${encuestaDetalle.es_sospechosa ? '#F43F5E' : infoDetalle.color}`, marginBottom: '14px' }}>
                <div style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 'bold', marginBottom: '4px' }}>RESPUESTA DEL CIUDADANO</div>
                <p style={{ margin: 0, fontSize: '14px', color: '#334155', lineHeight: '1.5' }}>{encuestaDetalle.respuesta || 'Sin respuesta registrada.'}</p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: '#64748B', marginBottom: '20px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <MapPin size={14} color={encuestaDetalle.es_sospechosa ? '#F43F5E' : '#00D4FF'} />
                  <span><strong>Localidad:</strong> {encuestaDetalle.barrios_colonias?.nombre || 'Sin asignar'}</span>
                </div>
                <div>
                  <strong>Fecha de registro:</strong> {new Date(encuestaDetalle.created_at).toLocaleString('es-MX')}
                </div>
                {encuestaDetalle.es_sospechosa ? (
                  <div style={{ color: '#E11D48', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <AlertTriangle size={14} /> Sospechosa: {textoEstadoEncuesta(encuestaDetalle)}
                  </div>
                ) : (
                  <div style={{ color: '#059669', fontWeight: 'bold' }}>Dentro del radio: {textoEstadoEncuesta(encuestaDetalle)}</div>
                )}
              </div>

              <button type="button" onClick={() => setEncuestaDetalle(null)} style={{ width: '100%', padding: '12px', background: '#0A1628', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 'bold', fontSize: '14px', cursor: 'pointer' }}>
                Cerrar
              </button>
            </div>
          </div>
        );
      })()}

      {confirmModal.visible && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000, padding: '20px' }}>
          <div style={{ background: 'white', borderRadius: '14px', padding: '28px', width: '100%', maxWidth: '440px', textAlign: 'center' }}>
            <h3 style={{ color: '#F43F5E' }}>{confirmModal.titulo}</h3>
            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button onClick={() => setConfirmModal({ visible: false, id: '', titulo: '' })} style={{ flex: 1, padding: '13px', background: '#F1F5F9', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>Cancelar</button>
              <button onClick={handleEliminar} style={{ flex: 1, padding: '13px', background: '#F43F5E', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>Eliminar</button>
            </div>
          </div>
        </div>
      )}
      <Toast mensaje={toastMensaje} visible={toastVisible} onClose={() => setToastVisible(false)} />
    </div>
  );
}

const labelStyle: React.CSSProperties = { display: 'block', marginBottom: '5px', fontWeight: 'bold', fontSize: '14px' };
const inputStyle: React.CSSProperties = { width: '100%', padding: '11px', borderRadius: '6px', border: '1px solid #E2E8F0', fontSize: '15px', boxSizing: 'border-box' };
const btnSecundario: React.CSSProperties = { flex: 1, padding: '12px', background: '#EEE', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' };
