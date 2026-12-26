import { useEffect, useState, useRef } from 'react';
import { 
  Search, User, Phone, Briefcase, MapPin, Download, Edit3, Trash2, 
  X, Loader2, Users, CheckCircle2, AlertTriangle, Shield, Plus, ChevronLeft, ChevronRight,
  Send
} from 'lucide-react';
import html2canvas from 'html2canvas';
import { supabase } from '../lib/supabaseClient';
import Toast from '../components/Toast';
import AvisoPrivacidad from '../components/AvisoPrivacidad';
import TarjetaSelector from '../components/TarjetaSelector';
import TarjetaPremium from '../components/TarjetaPremium';
import { offlineInsert } from '../lib/syncManager';
import { PARTIDOS_DB } from '../lib/config';

interface Persona {
  id: string; nombre_completo: string; telefono: string | null; ocupacion: string | null;
  correo_electronico: string | null; direccion: string | null; preferencia_voto: string | null;
  barrio_colonia_id: string | null; created_at: string; barrios_colonias: { nombre: string } | null;
}

interface ConfirmModalData { visible: boolean; titulo: string; mensaje: string; tipo: 'danger' | 'success' | 'warning'; onConfirm: () => void; }

export default function Personas() {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [barrios, setBarrios] = useState<{ id: string; nombre: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(null);
  
  const [page, setPage] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const PAGE_SIZE = 50;

  const [busqueda, setBusqueda] = useState('');
  const [filtroBarrio, setFiltroBarrio] = useState('');
  const [filtroVoto, setFiltroVoto] = useState('');
  
  const [personaEditar, setPersonaEditar] = useState<Persona | null>(null);
  const [personaNueva, setPersonaNueva] = useState<any | null>(null);
  const [guardando, setGuardando] = useState(false);
  
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMensaje, setToastMensaje] = useState('');

  const [avisoVisible, setAvisoVisible] = useState(false);
  const [aceptoAviso, setAceptoAviso] = useState(false);

  const [tarjetaVisible, setTarjetaVisible] = useState(false);
  const [personaSeleccionada, setPersonaSeleccionada] = useState<any>(null);
  const [datosTarjeta, setDatosTarjeta] = useState<{ tipo: string; eventoData: any } | null>(null);
  const tarjetaRef = useRef<HTMLDivElement>(null);

  const [confirmModal, setConfirmModal] = useState<ConfirmModalData>({ visible: false, titulo: '', mensaje: '', tipo: 'warning', onConfirm: () => {} });
  const mostrarConfirm = (titulo: string, mensaje: string, tipo: 'danger' | 'success' | 'warning', onConfirm: () => void) => setConfirmModal({ visible: true, titulo, mensaje, tipo, onConfirm });
  const cerrarConfirm = () => setConfirmModal({ ...confirmModal, visible: false });

  useEffect(() => {
    const fetchRole = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) { const { data } = await supabase.from('perfiles').select('rol').eq('id', user.id).single(); if (data) setUserRole(data.rol); }
    };
    fetchRole();
  }, []);

  const fetchPersonas = async () => {
    setLoading(true);
    let query = supabase.from('personas').select('id, nombre_completo, telefono, ocupacion, correo_electronico, direccion, preferencia_voto, barrio_colonia_id, created_at, barrios_colonias(nombre)', { count: 'exact' });

    if (busqueda.trim() !== '') query = query.ilike('nombre_completo', `%${busqueda}%`);
    if (filtroBarrio) query = query.eq('barrio_colonia_id', filtroBarrio);
    if (filtroVoto) query = query.eq('preferencia_voto', filtroVoto);

    const from = page * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    const { data, count, error } = await query.order('created_at', { ascending: false }).range(from, to);
    
    if (!error && data) {
      const procesadas = data.map((p: any) => ({ ...p, barrios_colonias: Array.isArray(p.barrios_colonias) ? p.barrios_colonias[0] : p.barrios_colonias }));
      setPersonas(procesadas as any);
      if (count !== null) setTotalCount(count);
    }
    setLoading(false);
  };

  useEffect(() => {
    const fetchBarrios = async () => { const { data } = await supabase.from('barrios_colonias').select('id, nombre').order('nombre'); if (data) setBarrios(data); };
    fetchBarrios();
  }, []);

  useEffect(() => { const timer = setTimeout(() => { setPage(0); fetchPersonas(); }, 500); return () => clearTimeout(timer); }, [busqueda, filtroBarrio, filtroVoto]);
  useEffect(() => { fetchPersonas(); }, [page]);
  useEffect(() => { if (personaEditar || personaNueva) setAceptoAviso(false); }, [personaEditar, personaNueva]);

  const abrirModalNueva = () => { setPersonaNueva({ nombre_completo: '', telefono: '', correo_electronico: '', ocupacion: '', direccion: '', barrio_colonia_id: '', preferencia_voto: '' }); };

  const abrirSelectorTarjeta = (persona: any) => {
    setPersonaSeleccionada(persona);
    setTarjetaVisible(true);
  };

  const handleGenerarTarjeta = (tipo: string, eventoData: any) => {
    setTarjetaVisible(false); 
    setDatosTarjeta({ tipo, eventoData }); 
    setToastMensaje('🎨 Generando imagen premium...');
    setToastVisible(true);
  };

  // 🚀 EFECTO PARA CAPTURAR LA IMAGEN
  useEffect(() => {
    if (!datosTarjeta || !tarjetaRef.current || !personaSeleccionada) return;

    const ejecutarCaptura = async () => {
      try {
        const images = Array.from(tarjetaRef.current!.querySelectorAll('img'));
        await Promise.all(images.map(img => {
          if (img.complete) return Promise.resolve();
          return new Promise(resolve => { img.onload = resolve; img.onerror = resolve; });
        }));

        const canvas = await html2canvas(tarjetaRef.current!, { 
          scale: 2, useCORS: true, backgroundColor: null, logging: false 
        });
        
        canvas.toBlob(async (blob) => {
          if (!blob) {
            setToastMensaje('❌ Error al crear el archivo de imagen.');
            setToastVisible(true); setDatosTarjeta(null); return;
          }

          const file = new File([blob], `tarjeta_${datosTarjeta.tipo}.png`, { type: 'image/png' });
          
          // Fix estricto: móvil vs PC
          const isMobile = /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 768;

          if (isMobile && navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              files: [file],
              title: 'Una tarjeta para ti',
              text: '¡Hola! Te compartimos esta tarjeta especial.'
            });
            setToastMensaje('✅ Tarjeta compartida con éxito');
          } else {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `tarjeta_${datosTarjeta.tipo}_${personaSeleccionada.nombre_completo.replace(/\s+/g, '_')}.png`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            setTimeout(() => URL.revokeObjectURL(url), 100);
            setToastMensaje('📥 Tarjeta descargada. Revisa tus descargas.');
          }
          setToastVisible(true);
          setDatosTarjeta(null); 
        }, 'image/png');

      } catch (error) {
        console.error('Error generando tarjeta:', error);
        setToastMensaje('❌ Error al generar la imagen.');
        setToastVisible(true); setDatosTarjeta(null);
      }
    };

    const timer = setTimeout(ejecutarCaptura, 200);
    return () => clearTimeout(timer);
  }, [datosTarjeta, personaSeleccionada]);

  const handleCrearPersona = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personaNueva) return;
    if (!aceptoAviso) { setToastMensaje('Debes confirmar el Aviso de Privacidad.'); setToastVisible(true); return; }

    setGuardando(true);
    const payloadLimpio = {
      nombre_completo: personaNueva.nombre_completo, telefono: personaNueva.telefono || null, correo_electronico: personaNueva.correo_electronico || null,
      ocupacion: personaNueva.ocupacion || null, direccion: personaNueva.direccion || null, barrio_colonia_id: personaNueva.barrio_colonia_id || null,
      preferencia_voto: personaNueva.preferencia_voto || null, consentimiento_aceptado: true, fecha_consentimiento: new Date().toISOString(),
      origen_captura: 'Captura manual', created_at: new Date().toISOString()
    };

    const res = await offlineInsert('personas', payloadLimpio);
    if (res.ok) {
      setPersonaNueva(null); setAceptoAviso(false);
      setToastMensaje(res.queued ? '📡 Sin señal: Persona guardada localmente.' : `¡${payloadLimpio.nombre_completo} registrado!`); setToastVisible(true); fetchPersonas();
    }
    setGuardando(false);
  };

  const handleGuardarEdicion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personaEditar) return;
    if (!aceptoAviso) { setToastMensaje('Debes confirmar el Aviso de Privacidad.'); setToastVisible(true); return; }

    setGuardando(true);
    const { error } = await supabase.from('personas').update({
        nombre_completo: personaEditar.nombre_completo, telefono: personaEditar.telefono, ocupacion: personaEditar.ocupacion,
        correo_electronico: personaEditar.correo_electronico, direccion: personaEditar.direccion,
        preferencia_voto: personaEditar.preferencia_voto, barrio_colonia_id: personaEditar.barrio_colonia_id,
      }).eq('id', personaEditar.id);

    if (error) setToastMensaje('Error al guardar: ' + error.message);
    else { setPersonaEditar(null); setAceptoAviso(false); setToastMensaje('¡Datos actualizados!'); fetchPersonas(); }
    setToastVisible(true); setGuardando(false);
  };

  const handleEliminar = (id: string, nombre: string) => {
    mostrarConfirm('¿Eliminar esta persona?', `Se eliminará a "${nombre}" del directorio.`, 'danger', async () => {
      cerrarConfirm(); const { error } = await supabase.from('personas').delete().eq('id', id);
      if (error) { setToastMensaje('Error al eliminar: ' + error.message); setToastVisible(true); }
      else { setToastMensaje(`${nombre} eliminado`); setToastVisible(true); fetchPersonas(); }
    });
  };

  const handleExportarCSV = async () => {
    if (userRole !== 'admin' && userRole !== 'director' && userRole !== 'coordinador') { setToastMensaje('⚠️ Permiso denegado.'); setToastVisible(true); return; }
    setToastMensaje('Generando CSV...'); setToastVisible(true);
    const { data } = await supabase.from('personas').select('*, barrios_colonias(nombre)');
    if (!data || data.length === 0) return;

    const encabezados = ['Nombre', 'Teléfono', 'Ocupación', 'Correo', 'Dirección', 'Preferencia Voto', 'Barrio/Colonia'];
    const filas = data.map(p => [ p.nombre_completo, p.telefono || '', p.ocupacion || '', p.correo_electronico || '', p.direccion || '', p.preferencia_voto || '', (Array.isArray(p.barrios_colonias) ? p.barrios_colonias[0]?.nombre : p.barrios_colonias?.nombre) || '' ]);

    const escapar = (val: string) => { let limpio = (val || '').replace(/"/g, '""'); if (/^[=+\-@]/.test(limpio)) limpio = "'" + limpio; return `"${limpio}"`; };
    const csv = [encabezados.map(escapar).join(','), ...filas.map(fila => fila.map(escapar).join(','))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url;
    link.download = `personas_${new Date().toISOString().split('T')[0]}.csv`; link.click(); URL.revokeObjectURL(url);
    setToastMensaje(`Se exportaron ${data.length} registros`); setToastVisible(true);
  };

  // 🛡️ ENMASCARAMIENTO DE PRIVACIDAD PARA ROL CONSULTA (AUDITORÍA A-02)
  const enmascararTelefono = (tel: string | null) => {
    if (!tel) return '';
    if (userRole === 'consulta') {
      const limpio = tel.trim();
      if (limpio.length >= 7) {
        return `${limpio.slice(0, 3)} ••• ${limpio.slice(-4)}`;
      }
      return '••••••••';
    }
    return tel;
  };

  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  return (
    <div>
      <h1 className="header-title">Directorio de Personas</h1>
      
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '20px', alignItems: 'center', justifyContent: 'space-between' }}>
        <p style={{ margin: 0, fontSize: '15px', fontWeight: 'bold', color: '#00D4FF' }}><Users size={18} style={{ verticalAlign: 'middle', marginRight: '6px' }} />{totalCount.toLocaleString()} personas registradas</p>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {(userRole === 'admin' || userRole === 'director' || userRole === 'coordinador') && (
            <button onClick={handleExportarCSV} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px', padding: '12px 20px', background: 'white', color: '#0066CC', border: '2px solid #0066CC', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' }}><Download size={16} /> Exportar Todo a CSV</button>
          )}
          {userRole !== 'consulta' && (
            <button onClick={abrirModalNueva} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '14px' }}><Plus size={16} /> Nueva Persona</button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', marginBottom: '25px' }}>
        <div style={{ position: 'relative' }}>
          <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#999' }} />
          <input type="text" placeholder="Buscar nombre..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} style={{ width: '100%', padding: '11px 11px 11px 40px', borderRadius: '6px', border: '1px solid #E2E8F0', fontSize: '14px', boxSizing: 'border-box' }} />
        </div>
        <select value={filtroBarrio} onChange={(e) => setFiltroBarrio(e.target.value)} style={{ padding: '11px', borderRadius: '6px', border: '1px solid #E2E8F0', fontSize: '14px', background: 'white' }}>
          <option value="">Todos los barrios/colonias</option>
          {barrios.map(b => <option key={b.id} value={b.id}>{b.nombre}</option>)}
        </select>
        <select value={filtroVoto} onChange={(e) => setFiltroVoto(e.target.value)} style={{ padding: '11px', borderRadius: '6px', border: '1px solid #E2E8F0', fontSize: '14px', background: 'white' }}>
          <option value="">Todas las preferencias</option>
          {PARTIDOS_DB.map(p => <option key={p.key} value={p.nombre}>{p.nombre}</option>)}
          <option value="Indeciso">Indeciso</option>
          <option value="Otro">Otro</option>
        </select>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '50px', color: '#00D4FF' }}><Loader2 size={32} className="animate-spin" /> Buscando en el servidor...</div>
      ) : personas.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '40px 20px' }}><User size={40} color="#00D4FF" style={{ opacity: 0.5, marginBottom: '15px' }} /><p style={{ color: '#64748B', fontSize: '15px' }}>No se encontraron resultados.</p></div>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '15px', marginBottom: '20px' }}>
            {personas.map(p => {
              const partidoInfo = PARTIDOS_DB.find(part => part.nombre === p.preferencia_voto);
              const colorBadge = partidoInfo ? partidoInfo.color : '#64748B';
              
              return (
              <div key={p.id} style={{ background: 'white', borderRadius: '10px', padding: '18px', boxShadow: '0 2px 8px rgba(0,0,0,0.06)', borderLeft: '4px solid #00D4FF', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1, minWidth: 0 }}>
                  <div style={{ background: '#00D4FF', color: 'white', width: '36px', height: '36px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '15px', flexShrink: 0 }}>{p.nombre_completo.charAt(0).toUpperCase()}</div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <h3 style={{ margin: 0, fontSize: '15px', wordBreak: 'break-word', color: '#0F172A' }}>{p.nombre_completo}</h3>
                    {p.preferencia_voto && (
                      <span style={{ display: 'inline-block', marginTop: '3px', padding: '2px 8px', background: colorBadge, color: 'white', borderRadius: '10px', fontSize: '11px', fontWeight: 'bold' }}>
                        {p.preferencia_voto}
                      </span>
                    )}
                  </div>
                </div>
                {p.telefono && <div style={{ fontSize: '13px', color: '#475569', display: 'flex', alignItems: 'center', gap: '6px' }}><Phone size={14} color="#00D4FF" /> {enmascararTelefono(p.telefono)}</div>}
                {p.barrios_colonias?.nombre && <div style={{ fontSize: '13px', color: '#475569', display: 'flex', alignItems: 'center', gap: '6px' }}><MapPin size={14} color="#00D4FF" /> {p.barrios_colonias.nombre}</div>}
                
                <div style={{ display: 'flex', gap: '8px', marginTop: '8px', paddingTop: '10px', borderTop: '1px solid #E2E8F0' }}>
                  <button onClick={() => abrirSelectorTarjeta(p)} style={{ flex: 1, padding: '8px', background: '#E0F2FE', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold', color: '#0284C7', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}>
                    <Send size={14} /> Tarjeta
                  </button>
                  {userRole !== 'consulta' && (
                    <>
                      <button onClick={() => setPersonaEditar(p)} style={{ flex: 1, padding: '8px', background: '#F1F5F9', border: 'none', borderRadius: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: 'bold', color: '#0F172A', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '5px' }}><Edit3 size={14} /> Editar</button>
                      <button onClick={() => handleEliminar(p.id, p.nombre_completo)} style={{ padding: '8px 12px', background: '#FFE4E6', border: 'none', borderRadius: '6px', cursor: 'pointer', color: '#F43F5E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Trash2 size={14} /></button>
                    </>
                  )}
                </div>
              </div>
            )})}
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

      {personaNueva && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '15px' }}>
          <div style={{ background: 'white', padding: '25px', borderRadius: '12px', width: '100%', maxWidth: '550px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}><h3 style={{ color: '#00D4FF', fontSize: '18px', margin: 0 }}>Nueva Persona</h3><button onClick={() => setPersonaNueva(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={22} /></button></div>
            <form onSubmit={handleCrearPersona} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div><label style={labelStyle}>Nombre completo *</label><input required type="text" value={personaNueva.nombre_completo} onChange={(e) => setPersonaNueva({...personaNueva, nombre_completo: e.target.value})} style={inputStyle} /></div>
              <div><label style={labelStyle}>Teléfono</label><input type="tel" value={personaNueva.telefono} onChange={(e) => setPersonaNueva({...personaNueva, telefono: e.target.value})} style={inputStyle} /></div>
              <div><label style={labelStyle}>Correo electrónico</label><input type="email" value={personaNueva.correo_electronico} onChange={(e) => setPersonaNueva({...personaNueva, correo_electronico: e.target.value})} style={inputStyle} /></div>
              <div><label style={labelStyle}>Ocupación</label><input type="text" value={personaNueva.ocupacion} onChange={(e) => setPersonaNueva({...personaNueva, ocupacion: e.target.value})} style={inputStyle} /></div>
              <div><label style={labelStyle}>Dirección</label><input type="text" value={personaNueva.direccion} onChange={(e) => setPersonaNueva({...personaNueva, direccion: e.target.value})} style={inputStyle} /></div>
              <div>
                <label style={labelStyle}>Barrio / Colonia</label>
                <select value={personaNueva.barrio_colonia_id} onChange={(e) => setPersonaNueva({...personaNueva, barrio_colonia_id: e.target.value})} style={inputStyle}><option value="">Sin asignar</option>{barrios.map(b => <option key={b.id} value={b.id}>{b.nombre}</option>)}</select>
              </div>
              <div>
                <label style={labelStyle}>Preferencia de voto</label>
                <select value={personaNueva.preferencia_voto} onChange={(e) => setPersonaNueva({...personaNueva, preferencia_voto: e.target.value})} style={inputStyle}>
                  <option value="">Sin definir</option>
                  {PARTIDOS_DB.map(p => <option key={p.key} value={p.nombre}>{p.nombre}</option>)}
                  <option value="Indeciso">Indeciso</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px', background: '#FEF3C7', borderRadius: '6px', borderLeft: '3px solid #F59E0B' }}>
                <input type="checkbox" id="acepto-aviso-nuevo" checked={aceptoAviso} onChange={(e) => setAceptoAviso(e.target.checked)} style={{ width: '18px', height: '18px', cursor: 'pointer', marginTop: '2px', flexShrink: 0 }} />
                <label htmlFor="acepto-aviso-nuevo" style={{ fontSize: '12px', color: '#475569', cursor: 'pointer', lineHeight: '1.5' }}>Confirmo que el titular ha leído y aceptado el <button type="button" onClick={() => setAvisoVisible(true)} style={{ background: 'none', border: 'none', color: '#00D4FF', cursor: 'pointer', textDecoration: 'underline', fontSize: '12px', fontWeight: 'bold', padding: 0 }}>Aviso de Privacidad</button>.</label>
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setPersonaNueva(null)} style={btnSecundario}>Cancelar</button>
                <button type="submit" className="btn-primary" style={{ flex: 1 }} disabled={guardando || !aceptoAviso}>Crear Persona</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {personaEditar && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, padding: '15px' }}>
          <div style={{ background: 'white', padding: '25px', borderRadius: '12px', width: '100%', maxWidth: '550px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}><h3 style={{ color: '#00D4FF', fontSize: '18px', margin: 0 }}>Editar Persona</h3><button onClick={() => setPersonaEditar(null)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={22} /></button></div>
            <form onSubmit={handleGuardarEdicion} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div><label style={labelStyle}>Nombre completo *</label><input required type="text" value={personaEditar.nombre_completo} onChange={(e) => setPersonaEditar({...personaEditar, nombre_completo: e.target.value})} style={inputStyle} /></div>
              <div><label style={labelStyle}>Teléfono</label><input type="tel" value={personaEditar.telefono || ''} onChange={(e) => setPersonaEditar({...personaEditar, telefono: e.target.value})} style={inputStyle} /></div>
              <div><label style={labelStyle}>Correo electrónico</label><input type="email" value={personaEditar.correo_electronico || ''} onChange={(e) => setPersonaEditar({...personaEditar, correo_electronico: e.target.value})} style={inputStyle} /></div>
              <div><label style={labelStyle}>Ocupación</label><input type="text" value={personaEditar.ocupacion || ''} onChange={(e) => setPersonaEditar({...personaEditar, ocupacion: e.target.value})} style={inputStyle} /></div>
              <div><label style={labelStyle}>Dirección</label><input type="text" value={personaEditar.direccion || ''} onChange={(e) => setPersonaEditar({...personaEditar, direccion: e.target.value})} style={inputStyle} /></div>
              <div>
                <label style={labelStyle}>Barrio / Colonia</label>
                <select value={personaEditar.barrio_colonia_id || ''} onChange={(e) => setPersonaEditar({...personaEditar, barrio_colonia_id: e.target.value || null})} style={inputStyle}><option value="">Sin asignar</option>{barrios.map(b => <option key={b.id} value={b.id}>{b.nombre}</option>)}</select>
              </div>
              <div>
                <label style={labelStyle}>Preferencia de voto</label>
                <select value={personaEditar.preferencia_voto || ''} onChange={(e) => setPersonaEditar({...personaEditar, preferencia_voto: e.target.value})} style={inputStyle}>
                  <option value="">Sin definir</option>
                  {PARTIDOS_DB.map(p => <option key={p.key} value={p.nombre}>{p.nombre}</option>)}
                  <option value="Indeciso">Indeciso</option>
                  <option value="Otro">Otro</option>
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px', padding: '12px', background: '#FEF3C7', borderRadius: '6px', borderLeft: '3px solid #F59E0B' }}>
                <input type="checkbox" id="acepto-aviso-edit" checked={aceptoAviso} onChange={(e) => setAceptoAviso(e.target.checked)} style={{ width: '18px', height: '18px', cursor: 'pointer', marginTop: '2px', flexShrink: 0 }} />
                <label htmlFor="acepto-aviso-edit" style={{ fontSize: '12px', color: '#475569', cursor: 'pointer', lineHeight: '1.5' }}>Confirmo que el titular ha leído y aceptado el <button type="button" onClick={() => setAvisoVisible(true)} style={{ background: 'none', border: 'none', color: '#00D4FF', cursor: 'pointer', textDecoration: 'underline', fontSize: '12px', fontWeight: 'bold', padding: 0 }}>Aviso de Privacidad</button>.</label>
              </div>
              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button type="button" onClick={() => setPersonaEditar(null)} style={btnSecundario}>Cancelar</button>
                <button type="submit" className="btn-primary" style={{ flex: 1 }} disabled={guardando || !aceptoAviso}>Guardar Cambios</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmModal.visible && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.65)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 2000, padding: '20px' }}>
          <div style={{ background: 'white', borderRadius: '14px', padding: '28px', width: '100%', maxWidth: '440px', boxShadow: '0 20px 50px rgba(0,0,0,0.3)', borderTop: `5px solid ${confirmModal.tipo === 'danger' ? '#F43F5E' : '#00D4FF'}` }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '15px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, minWidth: 0 }}>
                <div style={{ background: confirmModal.tipo === 'danger' ? '#FFE4E6' : '#E0F2FE', color: confirmModal.tipo === 'danger' ? '#F43F5E' : '#00D4FF', width: '46px', height: '46px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{confirmModal.tipo === 'success' ? <CheckCircle2 size={26} /> : <AlertTriangle size={26} />}</div>
                <h3 style={{ margin: 0, fontSize: '17px', color: '#0F172A', wordBreak: 'break-word', lineHeight: '1.3' }}>{confirmModal.titulo}</h3>
              </div>
              <button onClick={cerrarConfirm} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}><X size={20} color="#64748B" /></button>
            </div>
            <p style={{ fontSize: '14px', color: '#475569', lineHeight: '1.6', marginBottom: '25px' }}>{confirmModal.mensaje}</p>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={cerrarConfirm} style={{ flex: 1, padding: '13px', background: '#F1F5F9', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px', color: '#64748B' }}>Cancelar</button>
              <button onClick={confirmModal.onConfirm} style={{ flex: 1, padding: '13px', background: confirmModal.tipo === 'danger' ? '#F43F5E' : '#00D4FF', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px' }}>Sí, confirmar</button>
            </div>
          </div>
        </div>
      )}

      <AvisoPrivacidad visible={avisoVisible} onClose={() => setAvisoVisible(false)} onAceptar={() => setAceptoAviso(true)} mostrarBotonAceptar={true} />
      
      <TarjetaSelector 
        visible={tarjetaVisible} 
        onClose={() => setTarjetaVisible(false)} 
        persona={personaSeleccionada} 
        onGenerarTarjeta={handleGenerarTarjeta}
      />

      {datosTarjeta && (
        <TarjetaPremium 
          ref={tarjetaRef} 
          tipo={datosTarjeta.tipo as any} 
          persona={personaSeleccionada} 
          eventoData={datosTarjeta.eventoData} 
        />
      )}

      <Toast mensaje={toastMensaje} visible={toastVisible} onClose={() => setToastVisible(false)} />
    </div>
  );
}

const labelStyle: React.CSSProperties = { display: 'block', marginBottom: '5px', fontWeight: 'bold', fontSize: '14px' };
const inputStyle: React.CSSProperties = { width: '100%', padding: '11px', borderRadius: '6px', border: '1px solid #E2E8F0', fontSize: '15px', boxSizing: 'border-box' };
const btnSecundario: React.CSSProperties = { flex: 1, padding: '12px', background: '#EEE', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold' };
