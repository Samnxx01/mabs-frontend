import { useState } from 'react';
import { List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useBeneficiosOtorgados, type ParametrosBeneficio } from '@/app/hooks/useBeneficiosOtorgados';
import type { BeneficioOtorgado } from '@/app/services/beneficioPipelineAService';
import AyudaSecciones from '@/app/presentation/components/common/AyudaSecciones';
import { AYUDA_LISTADO_BENEFICIOS } from './ayudaBeneficio';

const ESTADOS: Record<BeneficioOtorgado['estado'], string> = {
  VIGENTE: 'Vigente', VENCIDO: 'Vencido', SIN_EFECTO: 'Sin efecto (desactivada o reemplazada)',
};
const fecha = (valor: string) => new Date(valor).toLocaleString('es-CO', { dateStyle: 'short', timeStyle: 'short' });
const pesos = (valor: number) => `$${Math.round(valor).toLocaleString('es-CO')}`;

/** Filas «parámetro: valor» de la regla guardada; los códigos se muestran con el nombre de su catálogo. */
function filasParametros({ regla, catalogos }: ParametrosBeneficio): [string, string][] {
  if (!regla) return [];
  const nombre = (lista: { codigo: string; label: string }[] | undefined, codigo: string) =>
    lista?.find(item => item.codigo === codigo)?.label || codigo;
  const pipeline = catalogos.pipelines.find(p => p.id === regla.codigo);
  const nivel = catalogos.niveles.find(n => n.id === regla.alcance);
  const efectos = regla.efectos.filter(codigo => codigo !== 'META_VENTAS').map(codigo => nombre(catalogos.efectos, codigo));
  const repite = regla.efectos.includes('REPETIR_AL_VENCER');
  const dias = regla.duracionHoras / 24;
  return [
    ['Beneficio', regla.activo ? 'Habilitado' : 'Deshabilitado'],
    ['Nombre', regla.nombre],
    ['Pipeline del catálogo', pipeline ? `${pipeline.nombre} · ${pipeline.label}` : 'Sin definir'],
    ['Meta', `${regla.meta} usuarios distintos`],
    ['Referidor directo', nivel?.nombre || 'Sin definir'],
    ['Vigencia otorgada', `${regla.duracionHoras} horas${Number.isInteger(dias) ? ` (${dias} ${dias === 1 ? 'día' : 'días'})` : ''}`],
    ['Condiciones de los referidos', regla.condiciones.map(codigo => nombre(catalogos.condiciones, codigo)).join(', ') || 'Ninguna'],
    ['Efectos · Pipeline A', efectos.join(', ') || 'Ninguno'],
    ['Máximo de renovaciones', !repite ? 'No se repite' : regla.maxRenovaciones ? String(regla.maxRenovaciones) : 'Sin límite'],
    ['Ventas · Pipeline B', regla.efectos.includes('META_VENTAS') ? `Debe vender más de ${pesos(regla.montoMinimoVentas ?? 0)}` : 'No se exigen'],
    ...(regla.conteoDesde ? [['Regla contando desde', fecha(regla.conteoDesde)] as [string, string]] : []),
  ];
}

/** Submodal de solo lectura: parámetros del beneficio y, debajo, sus beneficiarios. */
export default function BeneficiosOtorgadosDialog({ disabled }: { disabled: boolean }) {
  const [open, setOpen] = useState(false);
  const { parametros, errorParametros, lista, loading, error, irAPagina } = useBeneficiosOtorgados(open);
  return <>
    <Button type="button" variant="outline" size="sm" className="gap-2" disabled={disabled} onClick={() => setOpen(true)}><List className="h-4 w-4" />Listar beneficios</Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-2xl max-h-[85dvh] overflow-y-auto" ayuda={<AyudaSecciones secciones={AYUDA_LISTADO_BENEFICIOS} />}>
        <DialogHeader><DialogTitle>Beneficios</DialogTitle><DialogDescription>Parámetros guardados del beneficio y las membresías que ha activado.</DialogDescription></DialogHeader>
        <section aria-label="Parámetros del beneficio" className="space-y-2">
          <h3 className="text-sm font-semibold">Parámetros</h3>
          {errorParametros ? <p role="alert" className="text-sm">{errorParametros}</p> : !parametros ? <p role="status" className="text-sm">Cargando...</p>
            : !parametros.regla ? <p className="text-sm">Todavía no se han guardado parámetros.</p>
              : <dl className="divide-y rounded-md border text-xs">
                {filasParametros(parametros).map(([titulo, valor]) => <div key={titulo} className="grid gap-1 px-3 py-1.5 sm:grid-cols-[14rem_1fr]">
                  <dt className="text-muted-foreground">{titulo}</dt><dd className="font-medium">{valor}</dd></div>)}
              </dl>}
        </section>
        <section aria-label="Beneficiarios" className="space-y-2">
          <h3 className="text-sm font-semibold">Beneficiarios</h3>
          {error ? <p role="alert" className="text-sm">{error}</p> : !lista ? <p role="status" className="text-sm">Cargando...</p> : <div className="space-y-3" aria-busy={loading}>
            <p className="text-sm">Total otorgados: {lista.total}</p>
            {!lista.filas.length ? <p className="text-sm">Todavía no se ha otorgado ningún beneficio.</p> : <ul className="divide-y rounded-md border">
              {lista.filas.map(fila => <li key={fila.id} className="space-y-0.5 p-3 text-xs break-all">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm font-semibold">{fila.correo || 'Usuario sin correo'}</p>
                  <p className={fila.estado === 'VIGENTE' ? 'font-semibold' : 'text-muted-foreground'}>{ESTADOS[fila.estado]}</p>
                </div>
                <p>Perfil: {fila.perfiles.length ? fila.perfiles.map(p => `${p.nombre || 'Sin nombre'} (${p.tipo})`).join(', ') : 'sin perfil registrado'}</p>
                <p>Activado: {fecha(fila.fechaActivacion)} · Vence: {fecha(fila.fechaVencimiento)}</p>
                <p className="text-muted-foreground">{[fila.regla.nombre, fila.regla.meta !== null && `meta de ${fila.regla.meta} referidos`,
                  fila.regla.montoMinimoVentas !== null && `ventas de más de ${pesos(fila.regla.montoMinimoVentas)} (${fila.ventas} usadas)`,
                  fila.veces > 1 && `lo ha recibido ${fila.veces} veces`].filter(Boolean).join(' · ')}</p>
                {fila.referidos.length > 0 && <p className="text-muted-foreground">Referidos que contaron: {fila.referidos.map(correo => correo || 'sin correo').join(', ')}</p>}
              </li>)}
            </ul>}
            {lista.paginas > 1 && <div className="flex items-center justify-end gap-2 text-sm">
              <Button type="button" variant="outline" size="sm" disabled={loading || lista.pagina <= 1} onClick={() => irAPagina(lista.pagina - 1)}>Anterior</Button>
              <span>Página {lista.pagina} de {lista.paginas}</span>
              <Button type="button" variant="outline" size="sm" disabled={loading || lista.pagina >= lista.paginas} onClick={() => irAPagina(lista.pagina + 1)}>Siguiente</Button>
            </div>}
          </div>}
        </section>
      </DialogContent>
    </Dialog>
  </>;
}
