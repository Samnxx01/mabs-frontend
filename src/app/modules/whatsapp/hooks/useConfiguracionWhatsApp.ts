import { useClavesSistema } from '@/app/modules/claves-sistema/hooks/useClavesSistema';
import type { ClaveSistema, OrigenClave } from '@/app/modules/claves-sistema/types/clavesSistema.types';
import { ejecutarConAviso } from './avisos';
import { useEstadoWhatsApp } from './useEstadoWhatsApp';

const AYUDA: Record<string, string> = {
  WHATSAPP_ACCESS_TOKEN: 'API key: token de System User (Business Settings). El temporal del panel vence en horas.',
  WHATSAPP_PHONE_NUMBER_ID: 'ID del número (App Dashboard > WhatsApp > API Setup). No es el teléfono.',
  WHATSAPP_BUSINESS_ACCOUNT_ID: 'ID de la cuenta de WhatsApp Business (WABA).',
  WHATSAPP_APP_SECRET: 'App Dashboard > Configuración básica. Valida la firma del webhook.',
  WHATSAPP_VERIFY_TOKEN: 'Texto que tú inventas; se repite en el campo «Verify token» de Meta.',
};

const ORIGEN: Record<OrigenClave, { texto: string; variante: 'secondary' | 'destructive' }> = {
  COLECCION: { texto: 'Activa', variante: 'secondary' },
  ENTORNO: { texto: 'Desde .env', variante: 'secondary' },
  SIN_CONFIGURAR: { texto: 'Sin configurar', variante: 'destructive' },
};

/** Modelo de vista de las API keys de WhatsApp y de la conexión con Meta. Cambios de otras sesiones llegan por socket. */
export function useConfiguracionWhatsApp() {
  const claves = useClavesSistema();
  const meta = useEstadoWhatsApp();

  const aFila = (clave: ClaveSistema) => ({
    nombre: clave.nombre,
    ayuda: AYUDA[clave.nombre],
    etiqueta: ORIGEN[clave.origen],
    textoEditar: clave.parametrizada ? 'Reemplazar' : 'Configurar',
    puedeActivar: clave.parametrizada,
    textoEstado: clave.estado ? 'Desactivar' : 'Activar',
    editando: claves.editando === clave.nombre,
    editar: () => claves.editar(clave.nombre),
    alternar: () => void ejecutarConAviso(
      () => claves.cambiarEstado(clave.nombre, !clave.estado),
      `${clave.nombre} ${clave.estado ? 'desactivada' : 'activada'}.`,
    ),
    guardar: () => void ejecutarConAviso(claves.guardar, `${clave.nombre} guardada.`),
  });

  const { estado } = meta;
  const conexion = estado
    ? {
        conProblemas: Boolean(estado.errorConexion || estado.faltantes.length),
        titulo: estado.numero
          ? `Conectado: ${estado.numero.verified_name ?? ''} ${estado.numero.display_phone_number ?? ''}`
          : 'Sin conexión con Meta',
        lineas: [
          estado.errorConexion,
          estado.faltantes.length ? `Faltan: ${estado.faltantes.join(', ')}` : null,
          `Callback URL para Meta: ${estado.webhookUrl || 'define PUBLIC_BASE_URL en el backend'}`,
        ].filter((linea): linea is string => Boolean(linea)),
      }
    : null;

  return {
    error: claves.error,
    filas: claves.claves.filter((clave) => clave.nombre in AYUDA).map(aFila),
    valor: claves.valor,
    bloqueado: claves.ocupada !== null,
    puedeGuardar: Boolean(claves.valor.trim()) && claves.ocupada === null,
    setValor: claves.setValor,
    cancelar: () => claves.editar(null),
    conexion,
    consultando: meta.ocupado,
    probar: () => void ejecutarConAviso(meta.probar, 'Consulta completada.'),
    suscribir: () => void ejecutarConAviso(meta.suscribir, 'App suscrita a la cuenta.'),
  };
}

export type ConfiguracionWhatsAppVM = ReturnType<typeof useConfiguracionWhatsApp>;
export type FilaClaveVM = ConfiguracionWhatsAppVM['filas'][number];
