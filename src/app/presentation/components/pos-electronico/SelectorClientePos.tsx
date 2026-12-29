/**
 * Cliente opcional del tiquete POS entre los terceros activos; sin cliente se emite a «Consumidor Final». Sin lógica:
 * la búsqueda vive en `useBusquedaAdquirente`.
 * EN: Optional customer picker for the POS document.
 */
import { Button } from '@/components/ui/button';
import { useBusquedaAdquirente } from '@/app/hooks/facturacion/useBusquedasFactura';
import { BannerError, CampoInput } from '@/app/presentation/components/compras/CompraUi';
import type { Adquirente } from '@/app/types/facturacionServicios';

export default function SelectorClientePos({ cliente, onCambio }: { cliente: Adquirente | null; onCambio: (c: Adquirente | null) => void }): React.ReactElement {
  const b = useBusquedaAdquirente();
  if (cliente) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-2 text-sm">
        <span><strong>{cliente.nombre}</strong> · {cliente.documento}</span>
        <Button type="button" size="sm" variant="outline" onClick={() => onCambio(null)}>Consumidor final</Button>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <CampoInput etiqueta="Cliente (opcional)" placeholder="Nombre o documento (mínimo 2 caracteres)" valor={b.texto} onCambio={b.setTexto}
        ayuda="Sin cliente, el tiquete se emite a «Consumidor Final» (222222222222)." />
      <BannerError mensaje={b.error} />
      {b.cargando ? <p className="text-xs text-muted-foreground" role="status">Buscando…</p> : null}
      {b.datos.length > 0 ? (
        <ul className="max-h-40 overflow-y-auto rounded-md border border-border">
          {b.datos.map((a) => (
            <li key={a.id}>
              <button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-muted" onClick={() => { b.setTexto(''); onCambio(a); }}>{a.nombre} · {a.documento}</button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
