/**
 * Pestaña «Transmisión» de Configuración DIAN: parametrización por tenant de lo que se envía a la DIAN.
 * Sin lógica: todo viene de `useTransmisionDian` (hook → services/dianService).
 */
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useTransmisionDian } from '@/app/hooks/compras/useTransmisionDian';
import { useEntornoDian } from '@/app/hooks/compras/useEntornoDian';
import EntornoDianIndicador from './EntornoDianIndicador';
import type { AmbienteTransmisionDian, ModoTransmisionDian } from '@/app/services/dianService';
import { BannerError, CampoCheck, CampoSelect, SkeletonFilas } from './CompraUi';

const MODOS = [
  { valor: 'MANUAL', etiqueta: 'Manual (se transmite con el botón «Transmitir DIAN»)' },
  { valor: 'AUTOMATIC', etiqueta: 'Automático (se transmite al crear la factura)' },
];
const AMBIENTES = [
  { valor: 'HABILITACION', etiqueta: 'Habilitación (pruebas)' },
  { valor: 'PRODUCCION', etiqueta: 'Producción' },
];

export default function TransmisionDianView(): React.ReactElement {
  const t = useTransmisionDian();
  const e = useEntornoDian(t.form.environment);
  if (t.cargando) return <SkeletonFilas filas={4} />;
  return (
    <Card>
      <CardHeader><CardTitle className="text-base">Transmisión a la DIAN de este tenant</CardTitle></CardHeader>
      <CardContent className="space-y-4">
        <BannerError mensaje={t.error ?? undefined} />
        <p className="text-sm text-muted-foreground">
          Sin activar la transmisión, el botón «Transmitir DIAN» responde que no está activa para el tenant.
        </p>
        <EntornoDianIndicador entorno={e.entorno} error={e.error} cargando={e.cargando} avisos={e.avisos} />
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
