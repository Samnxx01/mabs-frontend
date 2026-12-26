/**
 * Selector de devolución de compra (opcional) para las notas: lista número, estado y total, y muestra el aviso cuando la
 * devolución elegida aún no está despachada. Sin lógica: opciones y aviso llegan de `useDevolucionesParaNota`.
 * EN: Purchase-return select for purchase notes (presentational).
 */
import { BannerInfo, CampoSelect } from './CompraUi';

export interface PropsSelectDevolucion {
  valor: string;
  opciones: Array<{ valor: string; etiqueta: string }>;
  aviso?: string | null;
  cargando?: boolean;
  error?: string | null;
  onCambio: (id: string) => void;
}

export default function SelectDevolucionCompraView(p: PropsSelectDevolucion): React.ReactElement {
  const vacio = p.cargando ? 'Cargando devoluciones…' : p.opciones.length ? 'Sin devolución (opcional)' : 'No hay devoluciones registradas';
  return (
    <div className="space-y-2">
      <CampoSelect etiqueta="Devolución de compra (opcional)" valor={p.valor} opciones={p.opciones} vacio={vacio} deshabilitado={p.cargando && !p.opciones.length} onCambio={p.onCambio} />
      {p.error ? <BannerInfo tipo="warning" mensaje={p.error} /> : null}
      <BannerInfo tipo="info" mensaje={p.aviso} />
    </div>
  );
}
