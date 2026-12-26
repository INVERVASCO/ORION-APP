import { createElement, type ReactNode } from 'react';
import type { Components } from 'react-markdown';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export const LOGO_BRIEFING = '/orion-logo.png';

const CIRCULADOS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩'];

export function quitarEncabezadoDuplicado(markdown: string) {
  const lineas = markdown.replace(/\r\n/g, '\n').split('\n');
  const esRegla = (linea: string) => /^(-{3,}|\*{3,}|_{3,})$/.test(linea.trim());
  const esFecha = (linea: string) => {
    const texto = linea.trim().replace(/^[#>*_\-\s]+/, '').replace(/\*\*/g, '');
    if (!texto || texto.length > 90) return false;
    if (/^(lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)\b/i.test(texto)) return true;
    return /(\d{1,2}\s+de\s+[a-záéíóúñ]+\s+de\s+\d{4})|(\d{4}-\d{2}-\d{2})|(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})/i.test(texto);
  };
  const esTituloBriefing = (linea: string) => {
    const texto = linea.trim()
      .replace(/^#{1,6}\s+/, '')
      .replace(/\*\*/g, '')
      .replace(/^>\s*/, '')
      .trim()
      .toLowerCase();
    if (!texto || texto.length > 140) return false;
    if (/^orion\b/.test(texto) && texto.length < 48) return true;
    return /briefing ejecutivo|briefing del d[ií]a|briefing diario/.test(texto);
  };

  let revisadas = 0;
  while (lineas.length && revisadas < 8) {
    const actual = lineas[0].trim();
    if (!actual || esRegla(actual) || esTituloBriefing(actual) || esFecha(actual)) {
      lineas.shift();
      continue;
    }
    revisadas += 1;
    break;
  }

  return lineas.join('\n')
    .replace(/^(?!#)([ \t>*-]*)([①②③④⑤⑥⑦⑧⑨⑩]|\d{1,2}[.)])\s+/gm, (_todo, prefijo: string, marca: string) => {
      const numero = CIRCULADOS.includes(marca) ? CIRCULADOS.indexOf(marca) + 1 : Number.parseInt(marca, 10);
      return `${prefijo}%%BADGE:${numero}%% `;
    })
    .replace(/([^\n])\n(?=[ \t>*-]*%%BADGE:)/g, '$1\n\n')
    .replace(/\p{Extended_Pictographic}/gu, '')
    .trim();
}

function tipoSeccion(titulo: string) {
  const texto = titulo.toLowerCase();
  if (/alerta|riesgo|crisis|amenaza/.test(texto)) return 'alerta';
  if (/oportunidad|crecimiento/.test(texto)) return 'oportunidad';
  if (/mensaje clave/.test(texto)) return 'mensaje';
  if (/nota operativa|nota final|^nota\b/.test(texto)) return 'nota';
  return 'normal';
}

function partirSecciones(markdown: string) {
  const lineas = markdown.split('\n');
  const secciones: { titulo: string; lineas: string[] }[] = [];
  let actual = { titulo: '', lineas: [] as string[] };
  lineas.forEach((linea) => {
    const titulo = linea.match(/^#{1,3}\s+(.+)$/);
    if (titulo) {
      if (actual.titulo || actual.lineas.some((item) => item.trim())) secciones.push(actual);
      actual = { titulo: titulo[1].replace(/\*\*/g, '').replace(/%%BADGE:\d+%%/g, '').trim(), lineas: [linea] };
    } else {
      actual.lineas.push(linea);
    }
  });
  if (actual.titulo || actual.lineas.some((item) => item.trim())) secciones.push(actual);
  return secciones
    .map((seccion) => ({ titulo: seccion.titulo, cuerpo: seccion.lineas.join('\n').trim() }))
    .filter((seccion) => seccion.cuerpo);
}

function nodosConBadge(children: ReactNode): ReactNode {
  const lista = Array.isArray(children) ? children : [children];
  return lista.map((child, indice) => {
    if (typeof child !== 'string') return child;
    const partes = child.split(/(%%BADGE:\d+%%)/g);
    return partes.map((parte, parteIndice) => {
      const marca = parte.match(/^%%BADGE:(\d+)%%$/);
      if (!parte) return null;
      if (marca) {
        return createElement('span', { className: 'num-badge', key: `${indice}-${parteIndice}` }, marca[1]);
      }
      return parte;
    });
  });
}

function componentesDe(tipo: string): Components {
  return {
    h1: ({ children }) => createElement('h2', null, nodosConBadge(children)),
    h2: ({ children }) => createElement('h2', null, nodosConBadge(children)),
    h3: ({ children }) => createElement('h3', null, nodosConBadge(children)),
    p: ({ children }) => createElement('p', null, nodosConBadge(children)),
    li: ({ children }) => createElement('li', null, nodosConBadge(children)),
    strong: ({ children }) => createElement('strong', null, nodosConBadge(children)),
    hr: () => null,
    blockquote: ({ children }) => createElement('blockquote', { className: tipo === 'alerta' ? 'alert-card' : undefined }, children),
  };
}

export function BriefingCuerpo({ markdown }: { markdown: string }) {
  const limpio = quitarEncabezadoDuplicado(markdown);
  return (
    <>
      {partirSecciones(limpio).map((seccion, indice) => {
        const tipo = tipoSeccion(seccion.titulo);
        return (
          <section key={`${seccion.titulo}-${indice}`} className={`seccion seccion-${tipo}`}>
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={componentesDe(tipo)}>
              {seccion.cuerpo}
            </ReactMarkdown>
          </section>
        );
      })}
    </>
  );
}

export function BriefingDocumento({ markdown, fecha, logo = LOGO_BRIEFING }: { markdown: string; fecha: string; logo?: string }) {
  return (
    <table className="print-sheet">
      <thead>
        <tr>
          <td><div className="print-pad-top" /></td>
        </tr>
      </thead>
      <tfoot>
        <tr>
          <td>
            <footer className="briefing-footer">
              <span>ORION Campaign Intelligence · Documento Confidencial · Generado el {fecha}</span>
            </footer>
          </td>
        </tr>
      </tfoot>
      <tbody>
        <tr>
          <td>
            <header className="briefing-cabecera">
              <div className="briefing-marca">
                <img className="briefing-logo" src={logo} alt="ORION" />
                <span>ORION · CAMPAIGN INTELLIGENCE</span>
              </div>
              <div className="briefing-fecha">{fecha}</div>
            </header>
            <h1 className="briefing-titulo">BRIEFING EJECUTIVO DIARIO</h1>
            <BriefingCuerpo markdown={markdown} />
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function estiloBriefing() {
  return `
    @page {
      size: A4;
      margin: 0;
      @bottom-right {
        content: counter(page);
        font-family: Inter, "Segoe UI", Arial, sans-serif;
        font-size: 8pt;
        color: #64748b;
        margin-right: 16mm;
        margin-bottom: 6mm;
      }
    }
    html, body { margin: 0; padding: 0; background: #fff; }
    #briefing-print, #briefing-print * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    #briefing-print {
      width: 210mm;
      margin: 0 auto;
      background: #fff;
      color: #1e293b;
      font-family: Inter, "Segoe UI", Arial, sans-serif;
      font-size: 10.5pt;
      line-height: 1.55;
    }
    #briefing-print .print-sheet { width: 100%; border-collapse: collapse; }
    #briefing-print .print-sheet td { padding: 0 16mm; vertical-align: top; }
    #briefing-print .print-pad-top { height: 14mm; }
    #briefing-print .briefing-footer {
      border-top: 1px solid #e2e8f0;
      padding: 4mm 0 10mm;
      font-size: 8.5pt;
      color: #64748b;
    }
    #briefing-print .briefing-cabecera {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      border-bottom: 3px solid #0891b2;
      padding-bottom: 10px;
      margin: 0 0 18px;
    }
    #briefing-print .briefing-marca { display: flex; align-items: center; gap: 10px; min-width: 0; }
    #briefing-print .briefing-logo { height: 56px; width: auto; display: block; }
    #briefing-print .briefing-marca span {
      color: #0f172a;
      font-size: 8.5pt;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    #briefing-print .briefing-fecha {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      color: #0f172a;
      font-weight: 600;
      font-size: 10pt;
      padding: 6px 10px;
      border-radius: 6px;
      white-space: nowrap;
    }
    #briefing-print .briefing-titulo {
      margin: 0 0 8px;
      color: #0f172a;
      font-size: 18pt;
      font-weight: 800;
      line-height: 1.2;
      break-after: avoid;
      page-break-after: avoid;
    }
    #briefing-print h2 {
      background: #f8fafc;
      border-left: 4px solid #0891b2;
      padding: 8px 12px;
      margin: 18px 0 10px;
      font-size: 13pt;
      font-weight: 700;
      color: #0f172a;
      line-height: 1.3;
      break-after: avoid;
      page-break-after: avoid;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    #briefing-print h3 { margin: 12px 0 6px; color: #0f172a; font-size: 12pt; font-weight: 700; break-after: avoid; }
    #briefing-print p { margin: 0 0 8px; }
    #briefing-print strong { color: #0f172a; font-weight: 700; }
    #briefing-print ul, #briefing-print ol { margin: 6px 0 10px 18px; padding-left: 6px; }
    #briefing-print ul { list-style: disc; }
    #briefing-print ol { list-style: decimal; }
    #briefing-print li { margin: 0 0 4px; break-inside: avoid; page-break-inside: avoid; }
    #briefing-print p, #briefing-print tr { break-inside: avoid; page-break-inside: avoid; }
    #briefing-print .num-badge {
      background: #0891b2;
      color: #fff;
      border-radius: 50%;
      width: 20px;
      height: 20px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 700;
      font-size: 9pt;
      margin-right: 6px;
      vertical-align: middle;
    }
    #briefing-print .seccion-alerta ul, #briefing-print .seccion-oportunidad ul { list-style: none; margin-left: 0; padding-left: 0; }
    #briefing-print .seccion-alerta > ul > li, #briefing-print .seccion-alerta > p, #briefing-print .seccion-alerta blockquote,
    #briefing-print .seccion-oportunidad > ul > li, #briefing-print .seccion-oportunidad > p {
      break-inside: avoid;
      page-break-inside: avoid;
      border-radius: 6px;
      padding: 10px 12px;
      margin: 0 0 8px;
    }
    #briefing-print .seccion-alerta > ul > li, #briefing-print .seccion-alerta > p, #briefing-print .seccion-alerta blockquote {
      background: #fef2f2;
      border: 1px solid #fecaca;
      border-left: 4px solid #dc2626;
    }
    #briefing-print .seccion-oportunidad > ul > li, #briefing-print .seccion-oportunidad > p {
      background: #f0fdfa;
      border: 1px solid #99f6e4;
      border-left: 4px solid #0d9488;
    }
    #briefing-print .seccion-alerta li p, #briefing-print .seccion-oportunidad li p { margin: 0; }
    #briefing-print .seccion-mensaje .key-message, #briefing-print .seccion-mensaje > p, #briefing-print .seccion-mensaje li {
      background: #0f172a;
      color: #f8fafc;
      border-left: 5px solid #06b6d4;
      padding: 14px 16px;
      border-radius: 8px;
      font-size: 11.5pt;
      font-style: italic;
      margin: 12px 0;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    #briefing-print .seccion-mensaje strong { color: #f8fafc; }
    #briefing-print .seccion-mensaje ul { list-style: none; margin: 0; padding: 0; }
    #briefing-print .seccion-nota > p, #briefing-print .seccion-nota li {
      background: #fffbeb;
      border: 1px solid #fde68a;
      padding: 10px 12px;
      border-radius: 6px;
      font-size: 9.5pt;
      color: #78350f;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    #briefing-print .seccion-nota strong { color: #78350f; }
  `;
}

export const ESTILO_BRIEFING = estiloBriefing();

export function documentoImpresionHtml(contenido: string, titulo: string) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${titulo}</title><style>${estiloBriefing()}</style></head><body><article id="briefing-print">${contenido}</article></body></html>`;
}
