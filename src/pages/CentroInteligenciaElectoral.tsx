import { useState, useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom'; 
import { 
  Brain, Target, AlertTriangle, MessageSquare, 
  Eye, Zap, Send, Loader2, Users, Radio, Megaphone, 
  DollarSign, MapPin, RefreshCw, Download, Dna
} from 'lucide-react';
import { invocarDeepSeek, SYSTEM_PROMPTS } from '../lib/deepseekClient';
import { recolectarContextoCampana, formatearContextoParaIA } from '../lib/cerebroCampana';
import type { ContextoCampana } from '../lib/cerebroCampana';
import { supabase } from '../lib/supabaseClient';
import { ORION_CONFIG } from '../lib/config'; // 🚀 IMPORTAMOS LA CONFIGURACIÓN

const TABS = [
  { key: 'SISTEMA', label: 'Sistema Nervioso', icono: '🧠', descripcion: 'Vista completa del cerebro' },
  { key: 'COPILOTO', label: 'Copiloto del Día', icono: '⚡', descripcion: 'Briefing con datos reales' },
  { key: 'ADN_EMOCIONAL', label: 'ADN Emocional', icono: '🧬', descripcion: 'Inteligencia psicológica' },
  { key: 'CHAT', label: 'Asistente IA', icono: '💬', descripcion: 'Pregunta lo que necesites' },
  { key: 'RIESGOS', label: 'Alertas de Riesgo', icono: '⚠️', descripcion: 'Secciones que requieren acción' },
  { key: 'OPOSITOR', label: 'Inteligencia', icono: '🕵️', descripcion: 'Análisis del oponente' },
];

const SYSTEM_PROMPT_ADN = `Eres un experto en psicología política, sociología y estrategia electoral.
Recibirás ÚNICAMENTE conteos estadísticos agregados por segmento de edad (18-30, 31-50, 50+) con los temas ciudadanos y detonantes emocionales detectados localmente (sin texto libre ni datos personales).
Con base en esas frecuencias agregadas, devuelve para cada segmento de edad:
1. El arquetipo dominante (Ej. "El joven frustrado", "La madre protectora").
2. El detonante emocional principal (miedo, orgullo, nostalgia, frustración, esperanza).
3. La narrativa estratégica recomendada para conectar con ese grupo.
Devuelve un resumen ejecutivo claro con viñetas, estratégico y accionable.`;

export default function CentroInteligenciaElectoral() {
  const [searchParams] = useSearchParams();
  const [tabActivo, setTabActivo] = useState('SISTEMA');

  useEffect(() => {
    const seccionParam = searchParams.get('seccion');
    if (seccionParam) {
      setTabActivo('CHAT');
    }
  }, [searchParams]);

  return (
    <div>
      <div style={{
        background: 'linear-gradient(135deg, #00A651 0%, #0066CC 100%)',
        borderRadius: '12px', padding: '25px', marginBottom: '25px',
        color: 'white', boxShadow: '0 8px 20px rgba(0,166,81,0.25)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
          <div style={{ background: 'rgba(255,255,255,0.2)', width: '60px', height: '60px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Brain size={32} />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '26px', fontWeight: '800' }}>Centro Neuronal de Campaña</h1>
            <p style={{ margin: '4px 0 0 0', opacity: 0.9, fontSize: '13px' }}>Sistema Nervioso Central · Inteligencia Electoral en Tiempo Real</p>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px', marginBottom: '20px' }}>
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setTabActivo(tab.key)}
            style={{
              background: tabActivo === tab.key ? 'linear-gradient(135deg, #00A651 0%, #0066CC 100%)' : 'white',
              color: tabActivo === tab.key ? 'white' : '#333',
              border: tabActivo === tab.key ? 'none' : '1px solid #E0E0E0',
              padding: '14px', borderRadius: '10px', cursor: 'pointer', textAlign: 'left',
              transition: 'all 0.3s',
              boxShadow: tabActivo === tab.key ? '0 4px 12px rgba(0,166,81,0.3)' : '0 2px 6px rgba(0,0,0,0.05)',
              display: 'flex', alignItems: 'center', gap: '10px'
            }}
          >
            <span style={{ fontSize: '22px' }}>{tab.icono}</span>
            <div>
              <div style={{ fontWeight: 'bold', fontSize: '13px' }}>{tab.label}</div>
              <div style={{ fontSize: '10px', opacity: 0.8 }}>{tab.descripcion}</div>
            </div>
          </button>
        ))}
      </div>

      <div className="card" style={{ minHeight: '400px' }}>
        {tabActivo === 'SISTEMA' && <TabSistemaNervioso />}
        {tabActivo === 'COPILOTO' && <TabCopiloto />}
        {tabActivo === 'ADN_EMOCIONAL' && <TabADNEmocional />}
        {tabActivo === 'CHAT' && <TabChat />}
        {tabActivo === 'RIESGOS' && <TabRiesgos />}
        {tabActivo === 'OPOSITOR' && <TabOpositor />}
      </div>
    </div>
  );
}

function TabSistemaNervioso() {
  const [contadores, setContadores] = useState({
    personas: 0, encuestas: 0, monitoreo_redes: 0, activismo: 0,
    problematicas: 0, gastos: 0, inteligencia: 0, eventos: 0, promesas: 0,
  });
  const [cargando, setCargando] = useState(true);
  const [refrescar, setRefrescar] = useState(0);

  useEffect(() => {
    const cargarContadores = async () => {
      setCargando(true);
      try {
        const [
          personasRes, encuestasRes, monitoreoRes, activismoRes, problematicasRes,
          gastosRes, inteligenciaRes, eventosRes, promesasRes,
        ] = await Promise.all([
          supabase.from('personas').select('*', { count: 'exact', head: true }),
          supabase.from('encuestas').select('*', { count: 'exact', head: true }),
          supabase.from('monitoreo_redes').select('*', { count: 'exact', head: true }),
          supabase.from('activismo').select('*', { count: 'exact', head: true }),
          supabase.from('problematicas').select('*', { count: 'exact', head: true }),
          supabase.from('gastos').select('monto'),
          supabase.from('inteligencia_competitiva').select('*', { count: 'exact', head: true }),
          supabase.from('eventos').select('*', { count: 'exact', head: true }),
          supabase.from('promesas').select('*', { count: 'exact', head: true }),
        ]);

        const totalGastos = (gastosRes.data || []).reduce(
          (sum: number, g: any) => sum + (parseFloat(g.monto) || 0), 0
        );

        setContadores({
          personas: personasRes.count || 0,
          encuestas: encuestasRes.count || 0,
          monitoreo_redes: monitoreoRes.count || 0,
          activismo: activismoRes.count || 0,
          problematicas: problematicasRes.count || 0,
          gastos: totalGastos,
          inteligencia: inteligenciaRes.count || 0,
          eventos: eventosRes.count || 0,
          promesas: promesasRes.count || 0,
        });
      } catch (err) {
        console.error('[TabSistemaNervioso] Error:', err);
      } finally {
        setCargando(false);
      }
    };
    cargarContadores();
  }, [refrescar]);

  const areas = [
    { icono: <Eye size={20} />, nombre: 'OJOS · Brigadistas', funcion: 'Capturan personas en el territorio', tabla: 'personas', color: '#00A651', valor: contadores.personas, unidad: 'capturas', formato: 'numero' },
    { icono: <Radio size={20} />, nombre: 'OÍDOS · Encuestadores', funcion: 'Reportan tendencias y encuestas', tabla: 'encuestas', color: '#2196F3', valor: contadores.encuestas, unidad: 'encuestas', formato: 'numero' },
    { icono: <Megaphone size={20} />, nombre: 'VOZ · Publicistas', funcion: 'Monitorean redes y competencia', tabla: 'monitoreo_redes', color: '#9C27B0', valor: contadores.monitoreo_redes, unidad: 'monitoreos', formato: 'numero' },
    { icono: <Users size={20} />, nombre: 'MEMORIA · Coordinadores', funcion: 'Registran activismo y estructura', tabla: 'activismo', color: '#FF9800', valor: contadores.activismo, unidad: 'activistas', formato: 'numero' },
    { icono: <MapPin size={20} />, nombre: 'PIERNAS · Operadores', funcion: 'Reportan problemáticas ciudadanas', tabla: 'problematicas', color: '#F44336', valor: contadores.problematicas, unidad: 'reportes', formato: 'numero' },
    { icono: <DollarSign size={20} />, nombre: 'BOLSILLO · Financiero', funcion: 'Controla gastos y presupuesto', tabla: 'gastos', color: '#4CAF50', valor: contadores.gastos, unidad: 'en gastos', formato: 'moneda' },
  ];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <Brain size={24} color="#00A651" />
        <h2 style={{ margin: 0, color: '#0066CC', fontSize: '20px' }}>Sistema Nervioso de la Campaña</h2>
        <button onClick={() => setRefrescar(r => r + 1)} disabled={cargando}
          style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: '6px', padding: '8px 16px', background: 'white', border: '2px solid #00A651', color: '#00A651', borderRadius: '8px', cursor: cargando ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '13px', opacity: cargando ? 0.6 : 1 }}>
          <RefreshCw size={14} /> {cargando ? 'Recargando...' : 'Recargar'}
        </button>
      </div>

      <div style={{ background: 'linear-gradient(135deg, rgba(0,166,81,0.03) 0%, rgba(0,102,204,0.03) 100%)', padding: '25px', borderRadius: '12px', marginBottom: '25px', borderLeft: '5px solid #00A651', textAlign: 'center' }}>
        <h2 style={{ margin: '0 0 12px 0', fontSize: '22px', fontWeight: '800', background: 'linear-gradient(135deg, #00A651 0%, #0066CC 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', lineHeight: '1.3' }}>
          Un candidato informado, un equipo conectado, una campaña imparable.
        </h2>
        <p style={{ margin: 0, fontSize: '14px', lineHeight: '1.7', color: '#555', maxWidth: '700px', marginLeft: 'auto', marginRight: 'auto' }}>
          Cada área de la campaña alimenta esta plataforma con datos del territorio. La IA conecta todo y le devuelve al candidato decisiones estratégicas.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px', marginBottom: '25px' }}>
        {areas.map((area, i) => (
          <div key={i} style={{ background: 'white', padding: '18px', borderRadius: '10px', borderLeft: `4px solid ${area.color}`, boxShadow: '0 2px 8px rgba(0,0,0,0.06)', display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <div style={{ background: `${area.color}15`, color: area.color, width: '40px', height: '40px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {area.icono}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#333', marginBottom: '4px' }}>{area.nombre}</div>
              <div style={{ fontSize: '12px', color: '#666', lineHeight: '1.5', marginBottom: '8px' }}>{area.funcion}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: `${area.color}12`, border: `1px solid ${area.color}40`, padding: '4px 10px', borderRadius: '20px' }}>
                  <span style={{ fontSize: '15px', fontWeight: '800', color: area.color }}>
                    {area.formato === 'moneda' ? `$${area.valor.toLocaleString('es-MX', { minimumFractionDigits: 0 })}` : area.valor.toLocaleString('es-MX')}
                  </span>
                  <span style={{ fontSize: '10px', color: '#666', fontWeight: '600' }}>{area.unidad}</span>
                </div>
                <code style={{ fontSize: '10px', background: '#F4F4F4', padding: '2px 8px', borderRadius: '4px', color: '#666' }}>{area.tabla}</code>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function nodosEnLinea(texto: string, clave: string) {
  const sinEnlaces = texto.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
  const partes = sinEnlaces.split(/(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|_[^_\n]+_|`[^`]+`)/g);
  return partes.filter((parte) => parte !== '').map((parte, indice) => {
    const key = `${clave}-${indice}`;
    const negrita = parte.match(/^\*\*([^*]+)\*\*$/) || parte.match(/^__([^_]+)__$/);
    if (negrita) return <strong key={key}>{negrita[1]}</strong>;
    const cursiva = parte.match(/^\*([^*]+)\*$/) || parte.match(/^_([^_]+)_$/);
    if (cursiva) return <em key={key}>{cursiva[1]}</em>;
    const codigo = parte.match(/^`([^`]+)`$/);
    if (codigo) return <span key={key}>{codigo[1]}</span>;
    return <span key={key}>{parte}</span>;
  });
}

function prepararBriefing(texto: string) {
  const lineas = texto.replace(/\r\n/g, '\n').split('\n');
  while (lineas.length && lineas[0].trim() === '') lineas.shift();
  if (!lineas.length) return '';
  const primera = lineas[0].trim()
    .replace(/^#{1,6}\s+/, '')
    .replace(/^>\s*/, '')
    .replace(/\*\*/g, '')
    .replace(/__/g, '')
    .trim()
    .toLowerCase();
  const org = ORION_CONFIG.organizacionNombre.trim().toLowerCase();
  if (
    primera === org
    || primera === 'orion'
    || primera === 'orion orion'
    || /^(briefing ejecutivo|briefing del d[ií]a|briefing diario)/.test(primera)
  ) {
    lineas.shift();
  }
  return lineas.join('\n');
}

function tituloNumerado(linea: string) {
  const coincidencia = linea.match(/^\d+[.)]\s+(.+)$/);
  if (!coincidencia) return null;
  const contenido = coincidencia[1].trim();
  const sinMarcas = contenido.replace(/\*\*/g, '').replace(/__/g, '').trim();
  const soloNegrita = /^\*\*[^*]+\*\*$/.test(contenido) || /^__[^_]+__$/.test(contenido);
  const esRotulo = sinMarcas.length <= 70 && sinMarcas === sinMarcas.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(sinMarcas);
  if (soloNegrita || esRotulo) return sinMarcas;
  return null;
}

function renderMarkdown(texto: string) {
  const lineas = prepararBriefing(texto).split('\n');
  const nodos: ReactNode[] = [];
  let i = 0;

  const esLista = (linea: string) => /^[-*•]\s+/.test(linea) || /^\d+[.)]\s+/.test(linea);
  const esEspecial = (linea: string) => (
    /^#{1,6}\s+/.test(linea)
    || /^>\s?/.test(linea)
    || esLista(linea)
    || /^(-{3,}|\*{3,}|_{3,})$/.test(linea)
    || /^\*\*[^*]+\*\*$/.test(linea)
    || linea.includes('|')
  );

  while (i < lineas.length) {
    const linea = lineas[i].trim();
    if (!linea || /^(-{3,}|\*{3,}|_{3,})$/.test(linea)) {
      i += 1;
      continue;
    }

    const titulo = linea.match(/^(#{1,6})\s+(.+)$/);
    if (titulo) {
      const Etiqueta = titulo[1].length <= 2 ? 'h2' : 'h3';
      nodos.push(<Etiqueta key={`h-${i}`}>{nodosEnLinea(titulo[2], `h-${i}`)}</Etiqueta>);
      i += 1;
      continue;
    }

    const seccion = tituloNumerado(linea);
    if (seccion) {
      nodos.push(<h3 key={`s-${i}`}>{seccion}</h3>);
      i += 1;
      continue;
    }

    if (/^\*\*[^*]+\*\*$/.test(linea)) {
      nodos.push(<h3 key={`b-${i}`}>{linea.slice(2, -2)}</h3>);
      i += 1;
      continue;
    }

    if (/^>\s?/.test(linea)) {
      const cita: string[] = [];
      const inicio = i;
      while (i < lineas.length && /^>\s?/.test(lineas[i].trim())) {
        cita.push(lineas[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      nodos.push(<blockquote key={`q-${inicio}`}>{nodosEnLinea(cita.join(' '), `q-${inicio}`)}</blockquote>);
      continue;
    }

    if (linea.includes('|') && i + 1 < lineas.length && lineas[i + 1].includes('|')) {
      const filas: string[] = [];
      const inicio = i;
      while (i < lineas.length && lineas[i].trim().includes('|')) {
        if (!/^[\s|:-]+$/.test(lineas[i].trim())) filas.push(lineas[i].trim());
        i += 1;
      }
      nodos.push(
        <table key={`t-${inicio}`}>
          <tbody>
            {filas.map((fila, filaIndice) => (
              <tr key={filaIndice}>
                {fila.replace(/^\|/, '').replace(/\|$/, '').split('|').map((celda, celdaIndice) => (
                  <td key={celdaIndice}>{nodosEnLinea(celda.trim(), `t-${inicio}-${filaIndice}-${celdaIndice}`)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>,
      );
      continue;
    }

    if (esLista(linea)) {
      const ordenada = /^\d+[.)]\s+/.test(linea);
      const items: string[] = [];
      const inicio = i;
      while (i < lineas.length) {
        const actual = lineas[i].trim();
        if (!actual) {
          const siguiente = lineas.slice(i + 1).find((candidata) => candidata.trim());
          if (siguiente && esLista(siguiente.trim()) && !tituloNumerado(siguiente.trim())) {
            i += 1;
            continue;
          }
          break;
        }
        if (tituloNumerado(actual)) break;
        if (!esLista(actual)) {
          if (items.length && /^\s{2,}\S/.test(lineas[i])) {
            items[items.length - 1] += ` ${actual}`;
            i += 1;
            continue;
          }
          break;
        }
        items.push(actual.replace(/^[-*•]\s+/, '').replace(/^\d+[.)]\s+/, ''));
        i += 1;
      }
      const Lista = ordenada ? 'ol' : 'ul';
      nodos.push(
        <Lista key={`l-${inicio}`}>
          {items.map((item, itemIndice) => (
            <li key={itemIndice}>{nodosEnLinea(item, `l-${inicio}-${itemIndice}`)}</li>
          ))}
        </Lista>,
      );
      continue;
    }

    const parrafo: string[] = [linea];
    const inicio = i;
    i += 1;
    while (i < lineas.length && lineas[i].trim() && !esEspecial(lineas[i].trim())) {
      parrafo.push(lineas[i].trim());
      i += 1;
    }
    nodos.push(<p key={`p-${inicio}`}>{nodosEnLinea(parrafo.join(' '), `p-${inicio}`)}</p>);
  }

  return nodos;
}

function BriefingDocumento({ texto, fecha }: { texto: string; fecha: string }) {
  return (
    <>
      <header className="briefing-cabecera">
        <p className="briefing-kicker">Briefing ejecutivo</p>
        <h1>{ORION_CONFIG.organizacionNombre}</h1>
        <p className="briefing-fecha">{fecha}</p>
      </header>
      {renderMarkdown(texto)}
    </>
  );
}

function TabCopiloto() {
  const [cargando, setCargando] = useState(false);
  const [briefing, setBriefing] = useState('');
  const [contexto, setContexto] = useState<ContextoCampana | null>(null);
  const [error, setError] = useState('');
  const estadoRef = useRef<HTMLDivElement>(null);

  const generarBriefing = async () => {
    setCargando(true);
    setError('');
    setBriefing('');
    setTimeout(() => {
      estadoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 30);
    try {
      const ctx = await recolectarContextoCampana();
      setContexto(ctx);
      const contextoTexto = formatearContextoParaIA(ctx);
      const respuesta = await invocarDeepSeek([
        { role: 'system', content: SYSTEM_PROMPTS.COPILOTO_DIARIO },
        { role: 'user', content: `DATOS REALES:\n\n${contextoTexto}\n\nGenera el briefing ejecutivo del día. Prioriza acciones concretas.` },
      ], { temperature: 0.6 });
      setBriefing(respuesta);
    } catch (err: any) {
      setError(err.message || 'No se pudo generar el briefing con el servicio de IA.');
      setTimeout(() => {
        estadoRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 30);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div>
      <style>{`
        .briefing-documento {
          background: #fff;
          color: #0f172a;
          font-family: Inter, Arial, sans-serif;
          font-size: 12pt;
          line-height: 1.45;
          box-shadow: none;
        }
        .briefing-documento h1,
        .briefing-documento h2,
        .briefing-documento h3 {
          color: #000;
          font-weight: 700;
          line-height: 1.25;
          page-break-after: avoid;
          break-after: avoid;
        }
        .briefing-documento h1 { font-size: 18pt; margin: 0; }
        .briefing-documento h2 { font-size: 14pt; margin: 16px 0 6px; }
        .briefing-documento h3 { font-size: 12pt; margin: 14px 0 4px; }
        .briefing-documento p { margin: 0 0 8px; }
        .briefing-documento strong { font-weight: 700; color: #000; }
        .briefing-documento ul,
        .briefing-documento ol { margin: 0 0 10px; padding-left: 1.2em; }
        .briefing-documento ul { list-style: disc; }
        .briefing-documento ol { list-style: decimal; }
        .briefing-documento li { margin: 0 0 4px; }
        .briefing-documento li::marker { color: #0f172a; }
        .briefing-documento blockquote {
          margin: 0 0 10px;
          padding: 0 0 0 10px;
          border-left: 2px solid #0f172a;
          color: #0f172a;
          background: transparent;
        }
        .briefing-documento table { width: 100%; border-collapse: collapse; margin: 0 0 12px; }
        .briefing-documento td { border: 1px solid #111827; padding: 6px 8px; vertical-align: top; }
        .briefing-cabecera {
          margin: 0 0 16px;
          padding: 0 0 8px;
          border-bottom: 1.5px solid #000;
        }
        .briefing-kicker {
          margin: 0 0 2px;
          color: #000;
          font-size: 11pt;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }
        .briefing-fecha { margin: 4px 0 0; color: #0f172a; font-size: 11pt; }
        #briefing-content {
          position: fixed;
          left: 0;
          top: 0;
          width: 180mm;
          max-height: 0;
          overflow: hidden;
          pointer-events: none;
        }
        @media print {
          html, body {
            background: #fff !important;
            color: #0f172a !important;
          }
          body * { visibility: hidden; }
          #briefing-content,
          #briefing-content * { visibility: visible; }
          #root { display: none !important; }
          #briefing-content {
            position: static;
            left: auto;
            top: auto;
            width: 100%;
            max-height: none;
            overflow: visible;
            visibility: visible;
            background: #fff !important;
            color: #0f172a !important;
            box-shadow: none !important;
            text-shadow: none !important;
          }
          #briefing-content * {
            background: transparent !important;
            box-shadow: none !important;
            text-shadow: none !important;
          }
          #briefing-content h1,
          #briefing-content h2,
          #briefing-content h3,
          #briefing-content p,
          #briefing-content li,
          #briefing-content blockquote,
          #briefing-content table,
          #briefing-content tr,
          #briefing-content .briefing-cabecera {
            page-break-inside: avoid;
            break-inside: avoid;
          }
        }
        @page { size: A4; margin: 15mm; }
      `}</style>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <Zap size={24} color="#00A651" />
        <h2 style={{ margin: 0, color: '#0066CC', fontSize: '20px' }}>Copiloto del Día</h2>
        <span style={{ background: '#E8F5E9', color: '#00A651', padding: '4px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>Datos reales en vivo</span>
      </div>

      <div ref={estadoRef} aria-live="polite">
        {!briefing && !cargando && (
          <div style={{ background: '#F4F6F9', padding: '30px 20px', borderRadius: '10px', marginBottom: '20px', borderLeft: '5px solid #00A651', textAlign: 'center' }}>
            <Brain size={48} color="#00A651" style={{ marginBottom: '15px', opacity: 0.7 }} />
            <p style={{ margin: '0 0 8px 0', fontSize: '16px', fontWeight: 'bold', color: '#333' }}>El cerebro está listo para pensar</p>
            <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#666', lineHeight: '1.6' }}>Voy a recolectar datos de las 6 áreas y generar tu briefing estratégico del día.</p>
            <button type="button" onClick={generarBriefing} className="btn-primary" style={{ padding: '12px 28px', fontSize: '15px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
              <Zap size={18} /> Generar Briefing del Día
            </button>
          </div>
        )}

        {cargando && (
          <div role="status" style={{ background: '#F0FDF4', padding: '36px 20px', borderRadius: '10px', marginBottom: '20px', border: '1px solid #BBF7D0', borderLeft: '5px solid #00A651', textAlign: 'center', color: '#00A651' }}>
            <Loader2 size={32} className="animate-spin" style={{ marginBottom: '12px', display: 'inline-block' }} />
            <p style={{ margin: '0 0 6px', fontWeight: 'bold', fontSize: '15px', color: '#0F172A' }}>Recolectando métricas de las 6 áreas y generando briefing...</p>
            <p style={{ margin: 0, fontSize: '13px', color: '#64748B' }}>Esto puede tardar unos segundos. No cierres esta ventana.</p>
          </div>
        )}

        {error && !cargando && (
          <div role="alert" style={{ background: '#FFF1F2', padding: '16px', borderRadius: '10px', border: '1px solid #FECDD3', borderLeft: '4px solid #E11D48', color: '#BE123C', fontSize: '14px', marginBottom: '20px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontWeight: '600' }}>
              <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: '2px' }} />
              <span>No se pudo generar el briefing: {error}</span>
            </div>
            <div>
              <button type="button" onClick={generarBriefing} style={{ padding: '8px 16px', background: '#E11D48', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <RefreshCw size={14} /> Reintentar
              </button>
            </div>
          </div>
        )}
      </div>

      {briefing && !cargando && (
        <div>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', flexWrap: 'wrap' }}>
            <button type="button" onClick={() => window.print()} className="btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px 20px', fontSize: '14px' }}>
              <Download size={16} /> Descargar Briefing en PDF
            </button>
            <button onClick={generarBriefing} style={{ padding: '12px 20px', background: 'white', border: '2px solid #00A651', color: '#00A651', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <RefreshCw size={16} /> Regenerar
            </button>
          </div>

          <div className="briefing-documento" style={{ background: '#fff', padding: '28px 32px', border: '1px solid #e5e7eb', borderRadius: '8px' }}>
            <BriefingDocumento texto={briefing} fecha={new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })} />
          </div>
        </div>
      )}
      {briefing && !cargando && createPortal(
        <div id="briefing-content" className="briefing-documento">
          <BriefingDocumento texto={briefing} fecha={new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })} />
        </div>,
        document.body,
      )}
    </div>
  );
}

function TabADNEmocional() {
  const [cargando, setCargando] = useState(false);
  const [analisis, setAnalisis] = useState('');
  const [error, setError] = useState('');
  const [cantidad, setCantidad] = useState(0);

  // Clasificador local Zero-PII: convierte texto libre en conteos agregados (jamás envía texto crudo a la IA)
  const CATEGORIAS_TEMA: Array<{ nombre: string; regex: RegExp }> = [
    { nombre: 'Agua y Servicios Básicos', regex: /\b(agua|drenaje|luz|alumbrado|basura|recolecci[oó]n|fuga|tubo)\b/i },
    { nombre: 'Seguridad y Vigilancia', regex: /\b(seguridad|inseguridad|robo|asalto|polic[ií]a|patrulla|violencia|miedo|delincuencia|crimen)\b/i },
    { nombre: 'Empleo, Jóvenes y Economía', regex: /\b(empleo|trabajo|salario|sueldo|dinero|negocio|oportunidad|j[oó]venes|juventud|estudio|beca|universidad|deporte)\b/i },
    { nombre: 'Calles, Baches e Infraestructura', regex: /\b(calle|bache|pavimento|carretera|transporte|puente|banqueta|tr[aá]fico|obra)\b/i },
    { nombre: 'Salud y Educación', regex: /\b(salud|hospital|cl[ií]nica|m[eé]dico|medicina|escuela|maestro|educaci[oó]n)\b/i },
    { nombre: 'Corrupción, Abandono y Desconfianza', regex: /\b(corrupci[oó]n|mentira|promesa|abandon|olvido|desepci|decepci|harto|rob|pol[ií]tico)\b/i },
    { nombre: 'Familias, Hijos y Adultos Mayores', regex: /\b(hijo|familia|madre|padre|adulto|mayor|abuelo|futuro|ni[nñ]o|pensión|pension)\b/i },
  ];

  const DETONANTES_EMOCION: Array<{ nombre: string; regex: RegExp }> = [
    { nombre: 'Frustración / Enojo', regex: /\b(harto|cansad|enojo|coraje|desepci|decepci|mentira|corrupci|basta|mal)\b/i },
    { nombre: 'Miedo / Preocupación', regex: /\b(miedo|temor|preocup|peligro|insegur|riesgo|futuro)\b/i },
    { nombre: 'Sensación de Abandono', regex: /\b(abandon|olvid|ignora|nadie|solo|desatend)\b/i },
    { nombre: 'Esperanza / Deseo de Cambio', regex: /\b(cambio|mejor|progreso|esperanza|apoyo|oportunidad|crecer|atenci[oó]n|respeto)\b/i },
    { nombre: 'Nostalgia / Identidad Local', regex: /\b(antes|extra[nñ]|historia|tradici[oó]n|tranquil|orgullo|comunidad)\b/i },
  ];

  const resumirSegmentoLocal = (respuestas: string[]) => {
    const temas: Record<string, number> = {};
    const emociones: Record<string, number> = {};

    respuestas.forEach((txt) => {
      let temaDetectado = false;
      CATEGORIAS_TEMA.forEach((cat) => {
        if (cat.regex.test(txt)) {
          temas[cat.nombre] = (temas[cat.nombre] || 0) + 1;
          temaDetectado = true;
        }
      });
      if (!temaDetectado) {
        temas['Otros temas generales'] = (temas['Otros temas generales'] || 0) + 1;
      }

      let emocionDetectada = false;
      DETONANTES_EMOCION.forEach((emo) => {
        if (emo.regex.test(txt)) {
          emociones[emo.nombre] = (emociones[emo.nombre] || 0) + 1;
          emocionDetectada = true;
        }
      });
      if (!emocionDetectada) {
        emociones['Tono neutral / descriptivo'] = (emociones['Tono neutral / descriptivo'] || 0) + 1;
      }
    });

    const fmt = (obj: Record<string, number>) => {
      const entries = Object.entries(obj).sort((a, b) => b[1] - a[1]);
      return entries.length > 0 ? entries.map(([k, v]) => `${k}: ${v}`).join(' | ') : 'Sin registros';
    };

    return `Total respuestas: ${respuestas.length}\nTemas detectados: ${fmt(temas)}\nEmociones detectadas: ${fmt(emociones)}`;
  };

  const generarAnalisis = async () => {
    setCargando(true);
    setError('');
    setAnalisis('');

    try {
      const { data, error } = await supabase
        .from('encuestas')
        .select('tipo, respuesta')
        .like('tipo', 'adn_%')
        .not('respuesta', 'is', null)
        .order('created_at', { ascending: false })
        .limit(1000);

      if (error) throw new Error(error.message);
      if (!data || data.length === 0) {
        setError('Aún no hay respuestas de ADN Emocional. Ve al módulo de Encuestas y captura algunas.');
        setCargando(false);
        return;
      }

      setCantidad(data.length);

      const segmentos: Record<string, string[]> = {
        'adn_18_30': [],
        'adn_31_50': [],
        'adn_50_mas': []
      };

      data.forEach((d: any) => {
        if (segmentos[d.tipo] && typeof d.respuesta === 'string') {
          segmentos[d.tipo].push(d.respuesta);
        }
      });

      // Solo estadísticas agregadas por tema y emoción; CERO texto libre sale hacia la IA (A-03 Opción A)
      const textoParaIA =
        `Tengo estadísticas agregadas de ${data.length} respuestas de ADN Emocional (cero texto libre ni datos personales):\n\n` +
        `--- SEGMENTO 18-30 AÑOS ---\n${resumirSegmentoLocal(segmentos['adn_18_30'])}\n\n` +
        `--- SEGMENTO 31-50 AÑOS ---\n${resumirSegmentoLocal(segmentos['adn_31_50'])}\n\n` +
        `--- SEGMENTO 50+ AÑOS ---\n${resumirSegmentoLocal(segmentos['adn_50_mas'])}\n`;

      const respuesta = await invocarDeepSeek([
        { role: 'system', content: SYSTEM_PROMPT_ADN },
        { role: 'user', content: textoParaIA }
      ], { temperature: 0.7 });

      setAnalisis(respuesta);

    } catch (err: any) {
      setError('Error al analizar: ' + err.message);
    } finally {
      setCargando(false);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <Dna size={24} color="#9C27B0" />
        <h2 style={{ margin: 0, color: '#9C27B0', fontSize: '20px' }}>ADN Emocional del Votante</h2>
        <span style={{ background: '#F3E5F5', color: '#9C27B0', padding: '4px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>Psicografía Electoral</span>
      </div>

      {!analisis && !cargando && (
        <div style={{ background: '#F3E5F5', padding: '30px 20px', borderRadius: '10px', marginBottom: '20px', borderLeft: '5px solid #9C27B0', textAlign: 'center' }}>
          <Brain size={48} color="#9C27B0" style={{ marginBottom: '15px', opacity: 0.7 }} />
          <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 'bold', color: '#333' }}>Descubre los sentimientos ocultos</h3>
          <p style={{ margin: '0 0 20px 0', fontSize: '13px', color: '#666', lineHeight: '1.6', maxWidth: '600px', marginLeft: 'auto', marginRight: 'auto' }}>
            El sistema clasifica localmente las encuestas por grupo de edad y envía a la IA <strong>únicamente conteos y categorías temáticas/emocionales agregadas</strong> (cero texto libre ni datos personales).
          </p>
          <button onClick={generarAnalisis} className="btn-primary" style={{ padding: '12px 28px', fontSize: '15px', display: 'inline-flex', alignItems: 'center', gap: '8px', background: '#9C27B0' }}>
            <Dna size={18} /> Analizar ADN Emocional
          </button>
        </div>
      )}

      {cargando && (
        <div style={{ background: '#F3E5F5', padding: '40px', borderRadius: '10px', textAlign: 'center', color: '#9C27B0' }}>
          <Loader2 size={32} className="animate-spin" style={{ marginBottom: '15px' }} />
          <p style={{ margin: 0, fontWeight: 'bold', fontSize: '15px' }}>🧬 Analizando psicografía y arquetipos...</p>
        </div>
      )}

      {error && <div style={{ background: '#FFEBEE', padding: '15px', borderRadius: '10px', borderLeft: '4px solid #C62828', color: '#C62828', fontSize: '14px' }}>⚠️ {error}</div>}

      {analisis && !cargando && (
        <div>
          <div style={{ display: 'flex', gap: '10px', marginBottom: '15px', flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', color: '#666' }}>Basado en <strong>{cantidad}</strong> respuestas ciudadanas.</span>
            <button onClick={generarAnalisis} style={{ marginLeft: 'auto', padding: '10px 15px', background: 'white', border: '2px solid #9C27B0', color: '#9C27B0', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <RefreshCw size={14} /> Volver a Analizar
            </button>
          </div>
          <div style={{ background: 'white', padding: '25px', borderRadius: '10px', border: '2px solid #9C27B0', fontSize: '14px', lineHeight: '1.8', color: '#333', whiteSpace: 'pre-wrap' }}>
            {analisis}
          </div>
        </div>
      )}
    </div>
  );
}

function TabChat() {
  const [searchParams] = useSearchParams();
  const seccionParam = searchParams.get('seccion');
  const pctParam = searchParams.get('pct');
  const riesgoParam = searchParams.get('riesgo');

  const [mensaje, setMensaje] = useState('');
  const [historial, setHistorial] = useState<{ tipo: 'user' | 'ia'; texto: string }[]>([
    { tipo: 'ia', texto: '¡Hola! Soy tu asistente estratégico. Pregúntame: "¿Qué problemática domina en Tula?", "¿Qué barrios están desatendidos?", "Dame 3 acciones para esta semana".' }
  ]);
  const [cargando, setCargando] = useState(false);

  const preguntasSugeridas = [
    '¿Qué problemática domina en el territorio?',
    '¿Qué barrios están desatendidos?',
    'Dame 3 acciones concretas para hoy',
  ];

  const enviarMensaje = async (texto: string) => {
    const pregunta = texto.trim();
    if (!pregunta || cargando) return;

    setHistorial(prev => [...prev, { tipo: 'user', texto: pregunta }]);
    setMensaje('');
    setCargando(true);

    try {
      const ctx = await recolectarContextoCampana();
      const contextoTexto = formatearContextoParaIA(ctx);
      const conversacionPrevia = historial.slice(-4).map(msg => ({
        role: msg.tipo === 'user' ? 'user' as const : 'assistant' as const,
        content: msg.texto,
      }));

      const respuesta = await invocarDeepSeek([
        { role: 'system', content: SYSTEM_PROMPTS.ASISTENTE_GENERAL },
        { role: 'user', content: `CONTEXTO ACTUAL:\n\n${contextoTexto}` },
        ...conversacionPrevia,
        { role: 'user', content: pregunta },
      ], { temperature: 0.5 });

      setHistorial(prev => [...prev, { tipo: 'ia', texto: respuesta }]);
    } catch (err: any) {
      setHistorial(prev => [...prev, { tipo: 'ia', texto: `⚠️ Error: ${err.message}` }]);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    if (seccionParam && historial.length === 1) {
      const preguntaAuto = `Analiza la Sección ${seccionParam}. Actualmente tiene una proyección de ${pctParam}% y un nivel de riesgo ${riesgoParam}. ¿Qué acciones tácticas específicas debo tomar esta semana en esta sección para mejorar la proyección?`;
      enviarMensaje(preguntaAuto);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seccionParam]);

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
        <MessageSquare size={24} color="#00A651" />
        <h2 style={{ margin: 0, color: '#0066CC', fontSize: '20px' }}>Asistente Conversacional</h2>
        <span style={{ background: '#E8F5E9', color: '#00A651', padding: '4px 12px', borderRadius: '12px', fontSize: '12px', fontWeight: 'bold' }}>Con contexto real</span>
      </div>

      <div style={{ background: '#F4F6F9', borderRadius: '10px', padding: '20px', maxHeight: '450px', overflowY: 'auto', marginBottom: '15px' }}>
        {historial.map((msg, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: msg.tipo === 'user' ? 'flex-end' : 'flex-start', marginBottom: '12px' }}>
            <div style={{ background: msg.tipo === 'user' ? 'linear-gradient(135deg, #00A651 0%, #0066CC 100%)' : 'white', color: msg.tipo === 'user' ? 'white' : '#333', padding: '12px 16px', borderRadius: '12px', maxWidth: '85%', fontSize: '14px', lineHeight: '1.6', boxShadow: '0 2px 5px rgba(0,0,0,0.05)', whiteSpace: 'pre-wrap' }}>
              {msg.texto}
            </div>
          </div>
        ))}
        {cargando && (
          <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: '12px' }}>
            <div style={{ background: 'white', padding: '12px 16px', borderRadius: '12px', display: 'flex', alignItems: 'center', gap: '10px', fontSize: '14px', color: '#666' }}>
              <Loader2 size={16} className="animate-spin" /> Recolectando datos reales...
            </div>
          </div>
        )}
      </div>

      {historial.length <= 1 && (
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '15px' }}>
          {preguntasSugeridas.map((p, i) => (
            <button key={i} onClick={() => enviarMensaje(p)} disabled={cargando} style={{ background: 'white', border: '1px solid #E0E0E0', borderRadius: '20px', padding: '8px 14px', fontSize: '12px', color: '#0066CC', cursor: cargando ? 'not-allowed' : 'pointer', fontWeight: '500', opacity: cargando ? 0.5 : 1 }}>
              {p}
            </button>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: '10px' }}>
        <input type="text" value={mensaje} onChange={(e) => setMensaje(e.target.value)} onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && enviarMensaje(mensaje)} placeholder="Escribe tu pregunta estratégica..." disabled={cargando} style={{ flex: 1, padding: '12px 16px', border: '1px solid #E0E0E0', borderRadius: '8px', fontSize: '14px', outline: 'none' }} />
        <button onClick={() => enviarMensaje(mensaje)} disabled={cargando || !mensaje.trim()} className="btn-primary" style={{ padding: '12px 24px', display: 'flex', alignItems: 'center', gap: '8px', opacity: cargando || !mensaje.trim() ? 0.5 : 1, cursor: cargando || !mensaje.trim() ? 'not-allowed' : 'pointer' }}>
          <Send size={16} /> Enviar
        </button>
      </div>
    </div>
  );
}

function TabRiesgos() {
  const [contexto, setContexto] = useState<ContextoCampana | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let montado = true;
    recolectarContextoCampana()
      .then(ctx => { if (montado) setContexto(ctx); })
      .catch(err => console.error('[TabRiesgos]', err))
      .finally(() => { if (montado) setCargando(false); });
    return () => { montado = false; };
  }, []);

  if (cargando) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: '#00A651' }}>
        <Loader2 size={32} className="animate-spin" style={{ marginBottom: '15px' }} />
        <p>Analizando alertas...</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
        <AlertTriangle size={24} color="#C62828" />
        <h2 style={{ margin: 0, color: '#C62828', fontSize: '20px' }}>Alertas de Riesgo Electoral</h2>
      </div>

      {contexto && contexto.seccionesCriticas.length > 0 && (
        <div style={{ marginBottom: '20px' }}>
          <h3 style={{ color: '#C62828', fontSize: '15px', marginBottom: '12px' }}>🚨 Top 5 Secciones en Riesgo</h3>
          {contexto.seccionesCriticas.map((s, i) => (
            <div key={i} style={{ background: '#FFEBEE', padding: '14px', borderRadius: '8px', marginBottom: '8px', borderLeft: '4px solid #C62828', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ color: '#C62828' }}>Sección {s.seccion}</strong>
                <div style={{ fontSize: '12px', color: '#666', marginTop: '3px' }}>Proyección: {s.pctProyeccion.toFixed(1)}%</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#C62828' }}>{s.votos.toLocaleString()}</div>
                <div style={{ fontSize: '10px', color: '#999' }}>votos en juego</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {contexto && contexto.barriosDesatendidos.length > 0 && (
        <div>
          <h3 style={{ color: '#F9A825', fontSize: '15px', marginBottom: '12px' }}>⚠️ Barrios Desatendidos</h3>
          {contexto.barriosDesatendidos.map((b, i) => (
            <div key={i} style={{ background: '#FFF8E1', padding: '14px', borderRadius: '8px', marginBottom: '8px', borderLeft: '4px solid #F9A825', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong style={{ color: '#333' }}>{b.nombre}</strong>
              <div style={{ fontSize: '12px', color: '#666' }}>{b.capturas} capturas · {b.activistas} activistas</div>
            </div>
          ))}
        </div>
      )}

      {contexto && contexto.seccionesCriticas.length === 0 && contexto.barriosDesatendidos.length === 0 && (
        <div style={{ background: '#E8F5E9', padding: '30px', borderRadius: '10px', textAlign: 'center', color: '#00A651' }}>
          <p style={{ margin: 0, fontSize: '14px', fontWeight: 'bold' }}>✅ No hay alertas críticas detectadas. La campaña va por buen camino.</p>
        </div>
      )}
    </div>
  );
}

function TabOpositor() {
  const [contexto, setContexto] = useState<ContextoCampana | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    let montado = true;
    recolectarContextoCampana()
      .then(ctx => { if (montado) setContexto(ctx); })
      .catch(err => console.error('[TabOpositor]', err))
      .finally(() => { if (montado) setCargando(false); });
    return () => { montado = false; };
  }, []);

  if (cargando) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: '#0066CC' }}>
        <Loader2 size={32} className="animate-spin" style={{ marginBottom: '15px' }} />
        <p>Analizando actividad del oponente...</p>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '20px' }}>
        <Eye size={24} color="#0066CC" />
        <h2 style={{ margin: 0, color: '#0066CC', fontSize: '20px' }}>Inteligencia Competitiva</h2>
      </div>

      {contexto && contexto.inteligenciaOpositor.length > 0 ? (
        <div>
          <p style={{ color: '#666', marginBottom: '15px', fontSize: '14px' }}>Últimos movimientos detectados del partido en el poder:</p>
          {contexto.inteligenciaOpositor.map((i, idx) => (
            <div key={idx} style={{ background: 'white', padding: '14px', borderRadius: '8px', marginBottom: '8px', borderLeft: '4px solid #0066CC', boxShadow: '0 2px 5px rgba(0,0,0,0.05)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                <span style={{ background: '#E3F2FD', color: '#0066CC', padding: '2px 10px', borderRadius: '10px', fontSize: '11px', fontWeight: 'bold', textTransform: 'uppercase' }}>{i.tipo}</span>
                <span style={{ fontSize: '11px', color: '#999' }}>{i.fecha}</span>
              </div>
              <p style={{ margin: 0, fontSize: '13px', color: '#333', lineHeight: '1.5' }}>{i.descripcion}</p>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ background: '#F4F6F9', padding: '30px', borderRadius: '10px', textAlign: 'center', color: '#666' }}>
          <Eye size={48} color="#0066CC" style={{ opacity: 0.4, marginBottom: '15px' }} />
          <p style={{ margin: 0, fontSize: '14px' }}>Aún no hay reportes de inteligencia competitiva registrados.</p>
        </div>
      )}
    </div>
  );
}
