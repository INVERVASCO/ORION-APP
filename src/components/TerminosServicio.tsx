import { X, FileText } from 'lucide-react';
import { ORION_CONFIG } from '../lib/config';

interface Props {
  visible: boolean;
  onClose: () => void;
}

export default function TerminosServicio({ visible, onClose }: Props) {
  if (!visible) return null;
  const org = ORION_CONFIG.organizacionNombre;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 3000, padding: '15px' }}>
      <div style={{ background: 'white', padding: '30px', borderRadius: '12px', width: '100%', maxWidth: '750px', maxHeight: '90vh', overflowY: 'auto', borderTop: '5px solid #0066CC' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ background: 'linear-gradient(135deg, #00A651 0%, #0066CC 100%)', color: 'white', width: '50px', height: '50px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <FileText size={26} />
            </div>
            <div>
              <h2 style={{ margin: 0, color: '#0066CC', fontSize: '20px' }}>Términos de Servicio</h2>
              <p style={{ margin: '4px 0 0 0', fontSize: '12px', color: '#666' }}>
                {org.toUpperCase()} · ORION Campaign Intelligence
              </p>
            </div>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
            <X size={24} color="#999" />
          </button>
        </div>

        <div style={{ fontSize: '13px', color: '#333', lineHeight: '1.7' }}>
          <p><strong>1. Objeto del Servicio</strong><br />
          ORION es una plataforma SaaS de inteligencia territorial y operación de campaña operada por INVERVASCO. El cliente conserva en todo momento la propiedad exclusiva de los datos que capture en la plataforma.</p>

          <p><strong>2. Licencia y Exclusividad Territorial</strong><br />
          Se otorga una licencia de uso por municipio, gremio o ciclo electoral. Por ética y compromiso con la victoria de nuestros clientes, no se licencia la misma instancia a dos contendientes dentro de la misma demarcación territorial durante el mismo proceso.</p>

          <p><strong>3. Arquitectura Búnker y Confidencialidad</strong><br />
          Cada organización opera en una instancia dedicada (Single-Tenant) con base de datos independiente en PostgreSQL, cifrado en tránsito (TLS 1.3) y en reposo (AES-256), y políticas de Row Level Security (RLS) por rol y territorio.</p>

          <p><strong>4. Protección de Datos Personales (LFPDPPP)</strong><br />
          El cliente es el Responsable del tratamiento de los datos personales que capture; INVERVASCO actúa como Encargado. El sistema aplica protocolos ARCO, bitácora inmutable de auditoría y Zero-PII hacia los motores de inteligencia artificial.</p>

          <p><strong>5. Uso Adecuado y Auditoría</strong><br />
          Queda estrictamente prohibido intentar vulnerar las políticas RLS, alterar coordenadas GPS (spoofing), extraer padrones o compartir credenciales. El sistema audita accesos, bloquea anomalías geodésicas y registra la bitácora de cambios.</p>

          <p><strong>6. Limitación de Responsabilidad</strong><br />
          La plataforma es una herramienta de apoyo estratégico, territorial y analítico. No garantiza resultados electorales ni sustituye la responsabilidad del cliente sobre la veracidad de los datos capturados en campo por su equipo.</p>

          <p><strong>7. Terminación y Acta de Destrucción</strong><br />
          Al término del contrato o del ciclo electoral, se entrega un volcado cifrado completo de la información y se procede a la destrucción irreversible de la instancia dedicada bajo acta contractual.</p>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '25px', justifyContent: 'flex-end' }}>
          <button onClick={onClose} style={{ padding: '12px 24px', background: '#F0F0F0', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '14px', color: '#666' }}>
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
}
