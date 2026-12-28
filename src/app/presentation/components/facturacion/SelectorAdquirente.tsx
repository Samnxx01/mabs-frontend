/** Selección del adquirente entre los terceros activos. Sin lógica: la búsqueda vive en su hook. */
import { Button } from '@/components/ui/button';
import { useBusquedaAdquirente } from '@/app/hooks/facturacion/useBusquedasFactura';
import { BannerError, CampoInput } from '@/app/presentation/components/compras/CompraUi';
import type { Adquirente } from '@/app/types/facturacionServicios';
import ConsultaAdquirenteDian from './ConsultaAdquirenteDian';

export default function SelectorAdquirente({ adquirente, onCambio }: { adquirente: Adquirente | null; onCambio: (a: Adquirente | null) => void }): React.ReactElement {
  const b = useBusquedaAdquirente();
  if (adquirente) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-sm">
        <span><strong>{adquirente.nombre}</strong> · {adquirente.documento}{adquirente.email ? ` · ${adquirente.email}` : ''}</span>
        <Button type="button" size="sm" variant="outline" onClick={() => onCambio(null)}>Cambiar</Button>
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <CampoInput etiqueta="Adquirente *" placeholder="Nombre o documento (mínimo 2 caracteres)" valor={b.texto} onCambio={b.setTexto} />
      <ConsultaAdquirenteDian onSeleccion={(a) => { b.setTexto(''); onCambio(a); }} />
      <BannerError mensaje={b.error} />
      {b.cargando ? <p className="text-xs text-muted-foreground" role="status">Buscando…</p> : null}
      {!b.cargando && !b.error && b.texto.trim().length >= 2 && b.datos.length === 0 ? <p className="text-xs text-muted-foreground">Sin resultados. Registre el tercero antes de facturar.</p> : null}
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
