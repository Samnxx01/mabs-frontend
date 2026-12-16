import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useMisComisionesVentas } from '@/app/hooks/perfil/useMisComisionesVentas';
const dinero = (value: number) => value.toLocaleString('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 });
export default function MisComisionesVentasModal() {
  const [open, setOpen] = useState(false);
  const { data, loading, error, page, setPage, recargar } = useMisComisionesVentas(open);
  return <>
    <Button type="button" variant="outline" onClick={() => setOpen(true)}>Mis comisiones</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-2xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>Mis comisiones de ventas</DialogTitle>
          <DialogDescription>Consulta tus comisiones confirmadas. Los valores corresponden a tu participación en cada venta.</DialogDescription>
        </DialogHeader>
        {loading ? <p role="status">Cargando comisiones...</p> : error ? <p role="alert">{error}</p> : <>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="border-b"><th className="p-2 text-left">Referencia</th><th className="p-2 text-left">Fecha</th><th className="p-2 text-right">Comisión</th><th className="p-2">Estado</th></tr></thead>
            <tbody>{data?.comisiones.map(item => <tr key={item.id} className="border-b"><td className="p-2">{item.referencia || 'Venta'}</td><td className="p-2">{item.fecha ? new Date(item.fecha).toLocaleDateString('es-CO') : '—'}</td><td className="p-2 text-right">{dinero(item.monto)}</td><td className="p-2 text-center">Confirmada</td></tr>)}</tbody>
          </table></div>
          {!data?.comisiones.length && <p>Aún no tienes comisiones confirmadas.</p>}
        </>}
        <div className="flex flex-wrap gap-2 justify-end"><Button variant="outline" onClick={recargar} disabled={loading}>Actualizar</Button><Button variant="outline" disabled={loading || page <= 1} onClick={() => setPage(v => v - 1)}>Anterior</Button><Button variant="outline" disabled={loading || !data?.hayMas} onClick={() => setPage(v => v + 1)}>Siguiente</Button></div>
      </DialogContent>
    </Dialog>
  </>;
}
