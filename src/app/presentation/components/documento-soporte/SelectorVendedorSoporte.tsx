/**
 * Selección del vendedor (proveedor no obligado a facturar) entre los terceros activos. Sin lógica: la búsqueda vive en
 * `useBusquedaAdquirente`. No ofrece la consulta de adquirente DIAN: el vendedor del documento soporte no factura.
 * EN: Seller picker from active third parties.
 */
import { Button } from '@/components/ui/button';
import { useBusquedaAdquirente } from '@/app/hooks/facturacion/useBusquedasFactura';
import { BannerError, CampoInput } from '@/app/presentation/components/compras/CompraUi';
import type { Adquirente } from '@/app/types/facturacionServicios';

export default function SelectorVendedorSoporte({ vendedor, onCambio }: { vendedor: Adquirente | null; onCambio: (v: Adquirente | null) => void }): React.ReactElement {
  const b = useBusquedaAdquirente();
  if (vendedor) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-sm">
        <span><strong>{vendedor.nombre}</strong> · {vendedor.documento}{vendedor.email ? ` · ${vendedor.email}` : ''}</span>
        <Button type="button" size="sm" variant="outline" onClick={() => onCambio(null)}>Cambiar</Button>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <CampoInput etiqueta="Vendedor *" placeholder="Nombre o documento (mínimo 2 caracteres)" valor={b.texto} onCambio={b.setTexto} ayuda="Proveedor no obligado a facturar, registrado en Terceros con su dirección." />
      <BannerError mensaje={b.error} />
      {b.cargando ? <p className="text-xs text-muted-foreground" role="status">Buscando…</p> : null}
      {!b.cargando && !b.error && b.texto.trim().length >= 2 && b.datos.length === 0 ? <p className="text-xs text-muted-foreground">Sin resultados. Registre el tercero antes de generar el documento.</p> : null}
      {b.datos.length > 0 ? (
        <ul className="max-h-48 overflow-y-auto rounded-md border border-border">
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
