/**
 * Pestaña «Transmisión» de Configuración DIAN: parametrización por tenant de lo que se envía a la DIAN.
 * Sin lógica: todo viene de `useTransmisionDian` (hook → services/dianService).
 */
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTransmisionDian } from '@/app/hooks/compras/useTransmisionDian';
import type { AmbienteTransmisionDian, EntornoDian, ModoTransmisionDian } from '@/app/services/dianService';
import { BannerError, CampoCheck, CampoSelect, SkeletonFilas } from './CompraUi';

const MODOS = [
  { valor: 'MANUAL', etiqueta: 'Manual (se transmite con el botón «Transmitir DIAN»)' },
  { valor: 'AUTOMATIC', etiqueta: 'Automático (se transmite al crear la factura)' },
];
const AMBIENTES = [
  { valor: 'HABILITACION', etiqueta: 'Habilitación (pruebas)' },
  { valor: 'PRODUCCION', etiqueta: 'Producción' },
];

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

/** Muestra a qué ambiente y host de la DIAN se está enviando realmente, y avisa si algo no coincide. */
function IndicadorEntornoDian({ entorno, avisos }: { entorno: EntornoDian; avisos: string[] }): React.ReactElement {
  const { ambiente, host, origen } = entorno.efectivo;
  const produccion = ambiente === 'PRODUCCION';
  return (
    <div role="status" className={`rounded-md border p-3 text-sm ${produccion ? 'border-red-300 bg-red-50' : 'border-emerald-300 bg-emerald-50'}`}>
      <p className="font-semibold">
        Apuntando a: {ETIQUETA_AMBIENTE[ambiente]}{host ? ` · ${host}` : ''}
      </p>
      <p className="text-xs text-muted-foreground">
        URL tomada de {ORIGEN[origen]}. Ambiente en la Configuración DIAN del tenant: {entorno.configurado.ambiente || 'sin definir'}.
      </p>
      {avisos.map((aviso) => <p key={aviso} className="mt-1 text-xs font-medium text-amber-700">⚠ {aviso}</p>)}
    </div>
  );
}

export default function TransmisionDianView(): React.ReactElement {
  const t = useTransmisionDian();
  if (t.cargando) return <SkeletonFilas filas={4} />;
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Transmisión a la DIAN de este tenant</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <BannerError mensaje={t.error ?? undefined} />
        <p className="text-sm text-muted-foreground">
          Sin activar la transmisión, el botón «Transmitir DIAN» responde que no está activa para el tenant.
        </p>
        {t.entorno && <IndicadorEntornoDian entorno={t.entorno} avisos={t.avisos} />}
        {!t.entorno && t.errorEntorno && (
          <p role="status" className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
            No se pudo determinar a qué ambiente de la DIAN se está apuntando: {t.errorEntorno}. Si acabas de actualizar, reinicia el backend para que exista el endpoint de entorno.
          </p>
        )}
        <div className="grid gap-3 md:grid-cols-2">
          <CampoCheck etiqueta="Transmisión activa" valor={t.form.enabled} onCambio={(v) => t.editar({ enabled: v })} />
          <CampoSelect etiqueta="Modo" valor={t.form.mode} opciones={MODOS} onCambio={(v) => t.editar({ mode: v as ModoTransmisionDian })} />
          <CampoSelect etiqueta="Ambiente" valor={t.form.environment} opciones={AMBIENTES} onCambio={(v) => t.editar({ environment: v as AmbienteTransmisionDian })} />
          <div className="space-y-2">
            <CampoCheck etiqueta="Transmitir facturas de venta" valor={t.form.transmitSaleInvoices} onCambio={(v) => t.editar({ transmitSaleInvoices: v })} />
            <CampoCheck etiqueta="Transmitir facturas de compra" valor={t.form.transmitPurchaseInvoices} onCambio={(v) => t.editar({ transmitPurchaseInvoices: v })} />
          </div>
        </div>
        <div className="flex gap-2">
          <Button disabled={t.guardando || !t.sucio} onClick={() => void t.guardar()}>{t.guardando ? 'Guardando…' : 'Guardar transmisión'}</Button>
          <Button variant="outline" disabled={t.guardando || !t.sucio} onClick={t.descartar}>Descartar cambios</Button>
        </div>
      </CardContent>
    </Card>
  );
}
