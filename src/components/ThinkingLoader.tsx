import { useEffect, useState } from 'react';
import { Brain, Activity, Target, Zap, CheckCircle2 } from 'lucide-react';

interface Props {
  active: boolean;
}

const mensajes = [
  { icono: <Brain size={20} />, texto: 'Recolectando datos de las 6 áreas...' },
  { icono: <Activity size={20} />, texto: 'Analizando tendencias territoriales...' },
  { icono: <Target size={20} />, texto: 'Calculando proyección de votos y riesgos...' },
  { icono: <Zap size={20} />, texto: 'Redactando estrategia del día...' },
  { icono: <CheckCircle2 size={20} />, texto: 'Casi listo, afinando detalles...' },
];

export default function ThinkingLoader({ active }: Props) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!active) {
      setIndex(0);
      return;
    }
    const interval = setInterval(() => {
      setIndex((prev) => (prev < mensajes.length - 1 ? prev + 1 : prev));
    }, 2500); // Cambia de mensaje cada 2.5 segundos

    return () => clearInterval(interval);
  }, [active]);

  if (!active) return null;

  return (
    <div style={{ 
      display: 'flex', flexDirection: 'column', alignItems: 'center', 
      justifyContent: 'center', padding: '60px 20px', minHeight: '300px' 
    }}>
      {/* Animación del cerebro pulsante */}
      <div style={{ 
        position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'center',
        width: '80px', height: '80px', marginBottom: '20px'
      }}>
        <style>{`
          @keyframes pulse-ring {
            0% { transform: scale(0.8); opacity: 0.5; }
            100% { transform: scale(1.5); opacity: 0; }
          }
          @keyframes pulse-core {
            0%, 100% { transform: scale(1); }
            50% { transform: scale(1.1); }
          }
          .pulse-ring { animation: pulse-ring 1.5s cubic-bezier(0.215, 0.61, 0.355, 1) infinite; }
          .pulse-core { animation: pulse-core 1.5s ease-in-out infinite; }
        `}</style>
        
        {/* Anillo exterior */}
        <div className="pulse-ring" style={{ 
          position: 'absolute', width: '100%', height: '100%', 
          borderRadius: '50%', backgroundColor: '#10B981', 
          filter: 'blur(8px)', zIndex: 1 
        }} />
        
        {/* Ícono central */}
        <div className="pulse-core" style={{ zIndex: 2, color: '#10B981', display: 'flex' }}>
          <Brain size={48} strokeWidth={1.5} />
        </div>
      </div>

      <h3 style={{ color: '#0F172A', marginBottom: '10px', fontSize: '18px', fontWeight: 'bold' }}>
        El cerebro está pensando
      </h3>

      {/* Mensajes rotativos */}
      <div style={{ 
        display: 'flex', alignItems: 'center', gap: '8px', 
        color: '#64748B', fontSize: '14px', 
        background: '#F8FAFC', padding: '10px 20px', 
        borderRadius: '20px', border: '1px solid #E2E8F0',
        transition: 'all 0.3s ease'
      }}>
        <div style={{ color: '#10B981', display: 'flex' }}>
          {mensajes[index].icono}
        </div>
        {mensajes[index].texto}
      </div>

      {/* Barra de progreso infinita (estética) */}
      <div style={{ width: '200px', height: '4px', background: '#E2E8F0', borderRadius: '2px', marginTop: '20px', overflow: 'hidden' }}>
        <div style={{
          width: '50%', height: '100%', background: '#10B981', borderRadius: '2px',
          animation: 'slideRight 1.5s infinite linear'
        }} />
        <style>{`
          @keyframes slideRight {
            0% { transform: translateX(-100%); }
            100% { transform: translateX(200%); }
          }
        `}</style>
      </div>
    </div>
  );
}
