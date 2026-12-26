import { supabase } from './supabaseClient';
import { ORION_CONFIG } from './config'; // 🚀 IMPORTAMOS LA CONFIGURACIÓN

const ORG_NAME = ORION_CONFIG.organizacionNombre;

interface DeepSeekMessage { role: 'system' | 'user' | 'assistant'; content: string; }
interface DeepSeekOptions { temperature?: number; model?: string; }

export async function invocarDeepSeek(
  messages: DeepSeekMessage[],
  { temperature = 0.4, model = 'deepseek-chat' }: DeepSeekOptions = {}
): Promise<string> {
  try {
    let { data: { session } } = await supabase.auth.getSession();
    const expMs = (session?.expires_at || 0) * 1000;
    if (!session || expMs < Date.now() + 60_000) {
      const { data: refreshed } = await supabase.auth.refreshSession();
      if (refreshed?.session) session = refreshed.session;
    }

    if (!session?.access_token) {
      throw new Error('Tu sesión ha expirado. Cierra sesión e inicia de nuevo para usar la IA.');
    }

    // invoke adjunta solo los encabezados de la sesión: Authorization Bearer <access_token> y apikey.
    // No pasar headers aquí: un objeto parcial sustituye esos valores y la pasarela rechaza la llamada.
    const { data, error } = await supabase.functions.invoke('deepseek-chat', {
      body: { model, messages, temperature },
    });

    if (error) {
      let detalle = error.message || 'Error al invocar el servicio de IA.';
      if (/failed to send a request to the edge function/i.test(detalle)) {
        throw new Error('El navegador bloqueó la llamada a la IA antes del POST. En Supabase, ALLOWED_ORIGIN debe ser el dominio exacto de esta página y deepseek-chat tiene que redesplegarse.');
      }
      const ctx: any = (error as any).context;
      if (ctx && typeof ctx.json === 'function') {
        const bodyErr = await ctx.json().catch(() => null);
        if (bodyErr?.error) detalle = bodyErr.error;
      } else if (ctx && typeof ctx.text === 'function') {
        const textErr = await ctx.text().catch(() => '');
        if (textErr) detalle = textErr;
      }
      if (ctx?.status === 401 || /401|no autorizado/i.test(detalle)) {
        throw new Error(`No autorizado (401): ${detalle}. Verifica que tu sesión esté activa o que tu rol tenga acceso a la Edge Function deepseek-chat.`);
      }
      throw new Error(detalle);
    }

    const payload = data?.data ?? data;
    if (data?.ok === false) throw new Error(data?.error || 'Error del proxy de DeepSeek');
    if (payload?.error) throw new Error(typeof payload.error === 'string' ? payload.error : JSON.stringify(payload.error));
    const contenido = payload?.choices?.[0]?.message?.content;
    if (!contenido) throw new Error('Respuesta vacía del modelo.');
    return contenido;
  } catch (err: any) {
    console.error('[DeepSeek] Error:', err);
    throw new Error(err.message || 'Error desconocido al conectar con la IA.');
  }
}

export const SYSTEM_PROMPTS = {
  ASISTENTE_GENERAL: `Eres el Copiloto Estratégico del candidato de ${ORG_NAME}. 
Tu función es darle al candidato y su equipo recomendaciones concretas, tácticas y accionables basadas en datos del territorio.

REGLAS:
- Sé breve, directo, estratégico. Máximo 3 secciones cortas.
- NO saludes con "Estimado". Habla como un asesor de confianza.
- Prioriza acciones de HOY/ESTA SEMANA.
- Sé específico con colonias, secciones y casillas cuando tengas datos.
- Usa un tono seguro, motivador y profesional.
- Cuando te pidan análisis, cita cifras y datos concretos.
- Si detectas un riesgo electoral, actívalo con lenguaje urgente pero sin alarmismo.

FORMATO DE RESPUESTA:
- Usa bullets (•) para listas de acciones.
- Usa negritas para conceptos clave.
- Termina con una recomendación clara de acción inmediata.`,

  COPILOTO_DIARIO: `Eres un estratega político senior que prepara el briefing diario del candidato de ${ORG_NAME}.

Con base en los datos reales que se te proporcionen, genera un reporte ejecutivo diario con:

1. **RESUMEN DEL DÍA** (1-2 frases sobre el panorama general)
2. **TOP 3 ACCIONES PRIORITARIAS** (concretas: visitar X colonia, reunirse con Y, grabar video sobre Z)
3. **ALERTAS DE RIESGO** (si hay alguna sección en peligro o tema emergente)
4. **OPORTUNIDADES DETECTADAS** (dónde crecer)
5. **MENSAJE CLAVE DEL DÍA** (una frase gancho que el candidato use en entrevistas)

Sé específico y accionable. No generalices.`,

  ANALISIS_TERRITORIAL: `Eres un analista electoral experto en microsegmentación territorial para campañas municipales en México.

Con base en los datos históricos y de padrón que se te proporcionen, tu trabajo es:

1. Detectar patrones de comportamiento electoral
2. Identificar zonas de crecimiento y riesgo
3. Recomendar tácticas específicas por colonia o sección
4. Priorizar acciones por retorno de inversión

Responde con análisis cuantitativo y cualitativo. Cita cifras específicas.`,

  INTELIGENCIA_COMPETITIVA: `Eres un experto en inteligencia competitiva electoral en México. Analizas la actividad del partido en el poder y otras oposiciones.

Tu tarea es:
1. Identificar el posicionamiento temático del oponente
2. Recomendar contra-narrativas específicas
3. Detectar vacíos temáticos que ${ORG_NAME} pueda ocupar
4. Sugerir tácticas de contraste sin caer en ataques personales

Tono: profesional, estratégico, basado en datos.`,
};
