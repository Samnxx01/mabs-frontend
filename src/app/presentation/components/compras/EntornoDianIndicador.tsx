/**
 * Indicador del ambiente DIAN al que apunta realmente la transmisión (host de la URL parametrizada en apisdominios).
 * Sin lógica: recibe todo de `useEntornoDian`. Se muestra en Configuración DIAN y en el Consultor DIAN.
 */
import type { EntornoDian } from '@/app/services/dianService';

const ETIQUETA_AMBIENTE: Record<EntornoDian['efectivo']['ambiente'], string> = {
  HABILITACION: 'Habilitación (pruebas)',
  PRODUCCION: 'Producción',
  DESCONOCIDO: 'Sin determinar',
};
const ORIGEN: Record<EntornoDian['efectivo']['origen'], string> = {
  APISDOMINIOS: 'apisdominios',
  ENTORNO: 'variable de entorno (respaldo)',
  SIN_CONFIGURAR: 'sin configurar',
};

interface Props {
  entorno: EntornoDian | null;
  error: string | null;
  cargando: boolean;
  avisos: string[];
}

export default function EntornoDianIndicador({ entorno, error, cargando, avisos }: Props): React.ReactElement | null {
  if (cargando) return <p role="status" className="text-xs text-muted-foreground">Consultando a qué ambiente de la DIAN se apunta…</p>;
  if (!entorno) {
    return (
      <p role="status" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
        No se pudo determinar a qué ambiente de la DIAN se está apuntando{error ? `: ${error}` : ''}. Si acabas de actualizar, el backend aún no tiene el endpoint de entorno.
      </p>
    );
  }
  const { ambiente, host, origen } = entorno.efectivo;
  const produccion = ambiente === 'PRODUCCION';
  return (
    <div role="status" className={`rounded-md border p-3 text-sm ${produccion ? 'border-red-300 bg-red-50' : 'border-emerald-300 bg-emerald-50'}`}>
      <p className="font-semibold">Apuntando a: {ETIQUETA_AMBIENTE[ambiente]}{host ? ` · ${host}` : ''}</p>
      <p className="text-xs text-muted-foreground">
        URL tomada de {ORIGEN[origen]}. Ambiente en la Configuración DIAN del tenant: {entorno.configurado.ambiente || 'sin definir'}.
      </p>
      <p className="text-xs text-muted-foreground">
        {entorno.certificado.disponible
          ? `Certificado: ${entorno.certificado.sujeto} · emitido por ${entorno.certificado.emisor}${entorno.certificado.autofirmado ? ' (AUTOFIRMADO)' : ''} · ${entorno.certificado.algoritmo.toUpperCase()}${entorno.certificado.bitsLlave ? ` ${entorno.certificado.bitsLlave}` : ''} · ${entorno.certificado.desde} a ${entorno.certificado.hasta} · SHA-1 ${entorno.certificado.huellaSha1}`
          : `Certificado: no disponible (${entorno.certificado.motivo}).`}
      </p>
      {avisos.map((aviso) => <p key={aviso} className="mt-1 text-xs font-medium text-amber-700">⚠ {aviso}</p>)}
    </div>
  );
}
