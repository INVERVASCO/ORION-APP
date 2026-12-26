import { createElement, type ReactNode } from 'react';
import type { Components } from 'react-markdown';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ORION_CONFIG } from './config';

export function quitarEncabezadoDuplicado(markdown: string) {
  const lineas = markdown.replace(/\r\n/g, '\n').split('\n');
  const org = ORION_CONFIG.organizacionNombre.trim().toLowerCase();
  const esRegla = (linea: string) => /^(-{3,}|\*{3,}|_{3,})$/.test(linea.trim());
  const esFecha = (linea: string) => {
    const texto = linea.trim().replace(/^[*_>#\s]+|[*_]+$/g, '');
    if (texto.length > 80) return false;
    return /(\d{1,2}\s+de\s+[a-záéíóúñ]+\s+de\s+\d{4})|(\d{4}-\d{2}-\d{2})|(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})/i.test(texto);
  };
  const esTituloBriefing = (linea: string) => {
    const texto = linea.trim()
      .replace(/^#{1,6}\s+/, '')
      .replace(/\*\*/g, '')
      .replace(/__/g, '')
      .replace(/^>\s*/, '')
      .trim()
      .toLowerCase();
    if (!texto || texto.length > 120) return false;
    if (texto === org || texto === 'orion' || texto === 'orion orion') return true;
    return /^(briefing ejecutivo|briefing del d[ií]a|briefing diario)\b/.test(texto);
  };

  while (lineas.length && (lineas[0].trim() === '' || esRegla(lineas[0]) || esTituloBriefing(lineas[0]) || esFecha(lineas[0]))) {
    lineas.shift();
  }
  return lineas.join('\n').replace(/\p{Extended_Pictographic}/gu, '').trim();
}

function tipoCaja(titulo: string) {
  const texto = titulo.toLowerCase();
  if (/alerta|riesgo|crisis|amenaza/.test(texto)) return 'alerta';
  if (/oportunidad|crecimiento/.test(texto)) return 'oportunidad';
  return '';
}

function partirSecciones(markdown: string) {
  const lineas = markdown.split('\n');
  const secciones: { titulo: string; lineas: string[] }[] = [];
  let actual = { titulo: '', lineas: [] as string[] };
  lineas.forEach((linea) => {
    const titulo = linea.match(/^#{1,3}\s+(.+)$/);
    if (titulo) {
      if (actual.titulo || actual.lineas.some((item) => item.trim())) secciones.push(actual);
      actual = { titulo: titulo[1].replace(/\*\*/g, '').trim(), lineas: [linea] };
    } else {
      actual.lineas.push(linea);
    }
  });
  if (actual.titulo || actual.lineas.some((item) => item.trim())) secciones.push(actual);
  return secciones.map((seccion) => ({
    titulo: seccion.titulo,
    cuerpo: seccion.lineas.join('\n').trim(),
  })).filter((seccion) => seccion.cuerpo);
}

const componentes: Components = {
  h1: ({ children }: { children?: ReactNode }) => createElement('h2', null, children),
  hr: () => null,
};

export function BriefingCuerpo({ markdown }: { markdown: string }) {
  const limpio = quitarEncabezadoDuplicado(markdown);
  return (
    <>
      {partirSecciones(limpio).map((seccion, indice) => {
        const caja = tipoCaja(seccion.titulo);
        const compacta = caja && seccion.cuerpo.length < 700;
        const clase = caja
          ? `alert-box${caja === 'oportunidad' ? ' oportunidad' : ''}${compacta ? ' compact' : ''}`
          : undefined;
        return (
          <section key={`${seccion.titulo}-${indice}`} className={clase}>
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={componentes}>
              {seccion.cuerpo}
            </ReactMarkdown>
          </section>
        );
      })}
    </>
  );
}

export function BriefingDocumento({ markdown, fecha, logo }: { markdown: string; fecha: string; logo: string }) {
  return (
    <>
      <header className="briefing-cabecera">
        <div className="logo-clip">
          <img className="briefing-logo" src={logo} alt="" />
        </div>
        <h1>{ORION_CONFIG.organizacionNombre}</h1>
        <p className="briefing-kicker">BRIEFING EJECUTIVO DIARIO</p>
        <p className="briefing-fecha">{fecha}</p>
      </header>
      <BriefingCuerpo markdown={markdown} />
    </>
  );
}

export const ESTILO_BRIEFING = `
  @page { size: A4; margin: 18mm 16mm; }
  #briefing-print, #briefing-print * { box-sizing: border-box; }
  #briefing-print {
    width: 100%;
    height: auto;
    overflow: visible;
    background: #fff;
    color: #0f172a;
    font-family: Inter, Arial, sans-serif;
    font-size: 12pt;
    line-height: 1.5;
  }
  #briefing-print .briefing-cabecera {
    margin: 0 0 14px;
    padding: 0 0 10px;
    border-bottom: 1.5px solid #0f172a;
    text-align: center;
    break-after: avoid;
    page-break-after: avoid;
  }
  #briefing-print .logo-clip {
    width: 86px;
    height: 72px;
    overflow: hidden;
    margin: 0 auto 2px;
  }
  #briefing-print .briefing-logo {
    width: 170px;
    max-width: none;
    height: auto;
    margin: -22px 0 0 -42px;
    display: block;
  }
  #briefing-print h1 {
    margin: 0;
    color: #000;
    font-size: 18pt;
    font-weight: 700;
    line-height: 1.2;
    break-inside: avoid;
    break-after: avoid;
    page-break-inside: avoid;
    page-break-after: avoid;
  }
  #briefing-print .briefing-kicker,
  #briefing-print .briefing-fecha {
    margin: 3px 0 0;
    color: #0f172a;
    font-size: 11pt;
  }
  #briefing-print .briefing-kicker {
    color: #000;
    font-weight: 700;
    letter-spacing: 0.04em;
  }
  #briefing-print h2 {
    margin: 16px 0 6px;
    color: #0b3a75;
    font-size: 13pt;
    font-weight: 700;
    line-height: 1.3;
    border-bottom: 1px solid #dbe3ee;
    break-inside: avoid;
    break-after: avoid;
    page-break-inside: avoid;
    page-break-after: avoid;
  }
  #briefing-print h3 {
    margin: 12px 0 4px;
    color: #000;
    font-size: 12pt;
    font-weight: 700;
    break-inside: avoid;
    break-after: avoid;
    page-break-inside: avoid;
    page-break-after: avoid;
  }
  #briefing-print p { margin: 0 0 8px; }
  #briefing-print strong { color: #000; font-weight: 700; }
  #briefing-print ul, #briefing-print ol { margin: 0 0 8px; padding-left: 1.25em; }
  #briefing-print ul { list-style: disc; }
  #briefing-print ol { list-style: decimal; }
  #briefing-print li { margin: 0 0 4px; }
  #briefing-print li::marker { color: #0f172a; }
  #briefing-print p,
  #briefing-print li,
  #briefing-print tr,
  #briefing-print h1,
  #briefing-print h2,
  #briefing-print h3 {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  #briefing-print blockquote {
    margin: 8px 0;
    padding: 8px 12px;
    border-left: 3px solid #0b3a75;
    background: #f8fafc;
    color: #0f172a;
  }
  #briefing-print .alert-box {
    margin: 10px 0 12px;
    padding: 10px 12px;
    border-left: 4px solid #b91c1c;
    background: #fff7f7;
  }
  #briefing-print .alert-box.oportunidad {
    border-left-color: #047857;
    background: #f3faf6;
  }
  #briefing-print .alert-box.compact {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  #briefing-print .alert-box h2,
  #briefing-print .alert-box h3 {
    margin-top: 0;
    border-bottom: none;
    background: transparent;
  }
  #briefing-print table { width: 100%; border-collapse: collapse; margin: 0 0 10px; }
  #briefing-print td, #briefing-print th {
    border: 1px solid #cbd5e1;
    padding: 6px 8px;
    text-align: left;
    vertical-align: top;
  }
  @media print {
    html, body { background: #fff !important; color: #0f172a !important; }
    body * { visibility: hidden; }
    #briefing-print, #briefing-print * { visibility: visible; }
    #briefing-print {
      position: static;
      width: 100%;
      height: auto;
      overflow: visible;
      background: #fff;
    }
  }
`;
