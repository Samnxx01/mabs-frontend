import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Route, TipoNodoRuta, AccessTypeOption } from '@/app/services/routesService';
import { normalizeMongoId, resolveRouteApiId } from '@/app/utils/normalizeMongoId';
import ComponenteSelect from './ComponenteSelect';
import IconoRutaSelect from './IconoRutaSelect';
import type { RutaForm } from '../editarRutaForm';
import { useRutaDatosForm } from '../hooks/useRutaDatosForm';

interface Props {
  form: RutaForm; onChange: (form: RutaForm) => void;
  rutas: Route[]; tipos: TipoNodoRuta[]; accesos: AccessTypeOption[];
  rutaId?: string; bloqueado?: boolean; puedeCambiarEstado?: boolean;
  /** Al crear: la ruta se arma sola como path del padre (suite/módulo) + nombre en formato slug. */
  pathAutomatico?: boolean;
  /** Al editar: ruta guardada. La ruta sigue al nodo padre y se muestra el valor anterior. */
  original?: RutaForm | null;
  /** Oculta «Heredar de otra ruta» (al crear no se usa; el editor de rutas existentes lo conserva). */
  ocultarHerencia?: boolean;
  /** Estado de «Editar la ruta manualmente» controlado desde fuera (para conservarlo en el borrador). */
  pathManual?: boolean;
  onPathManualChange?: (manual: boolean) => void;
}

/** Campos compartidos; cada acción conserva su propio componente y su API de escritura. */
export default function RutaDatosForm({ form, onChange, rutas, tipos, accesos, rutaId = '', bloqueado = false, puedeCambiarEstado = true, pathAutomatico = false, original, ocultarHerencia = false, pathManual: pathManualExterno, onPathManualChange }: Props) {
  const {
    nivelPendiente, pathManual, setPathManual, componentes, anteriores, puedeAutomatizar, pathAnterior, automatico, niveles,
    seleccionAccesos, publico, privado, conPath, cambiar, tiposDisponibles, rutasHeredables, accesosVisibles,
  } = useRutaDatosForm({
    form, onChange, rutas, tipos, accesos, rutaId, pathAutomatico, original,
    pathManualExterno, onPathManualChange,
  });
  return (
            <fieldset disabled={bloqueado} className="grid min-w-0 gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="editar-ruta-tipo">Tipo de nodo</Label><Select value={form.tipoNodoId} onValueChange={(id) => onChange(conPath({ ...form, tipoNodoId: id, padreId: '' }))} disabled={bloqueado}><SelectTrigger id="editar-ruta-tipo"><SelectValue /></SelectTrigger><SelectContent>{tiposDisponibles.map((item) => <SelectItem key={normalizeMongoId(item)} value={normalizeMongoId(item)}>{item.nombre || item.codigo}</SelectItem>)}</SelectContent></Select></div>
              {niveles.map(({ order, elegido, opciones, nombreNivel, bloqueadoPorPadre }) => (
                <div key={order} className="space-y-2"><Label>{nombreNivel || 'Nodo padre'}</Label><Select value={elegido ? resolveRouteApiId(elegido) : ''} onValueChange={(id) => cambiar('padreId', id)} disabled={bloqueado || bloqueadoPorPadre}><SelectTrigger aria-label={`Seleccionar ${nombreNivel || 'padre'}`}><SelectValue placeholder="Selecciona un nodo" /></SelectTrigger><SelectContent>{opciones.map((item) => <SelectItem key={resolveRouteApiId(item)} value={resolveRouteApiId(item)}>{item.name}</SelectItem>)}</SelectContent></Select></div>
              ))}
              <div className="space-y-2"><Label htmlFor="editar-ruta-nombre">Nombre</Label><Input id="editar-ruta-nombre" required value={form.name} onChange={(e) => cambiar('name', e.target.value)} /></div>
              <div className="space-y-2">
                <Label htmlFor="editar-ruta-path">Ruta</Label>
                <Input id="editar-ruta-path" required value={form.path} readOnly={automatico}
                  placeholder={automatico ? 'Se arma con la suite, el módulo y el nombre' : undefined}
                  onChange={(e) => cambiar('path', e.target.value)} />
                {nivelPendiente && <p className="text-xs text-amber-700">Selecciona {nivelPendiente} para completar la ruta.</p>}
                {pathAnterior && <p className="break-all text-xs text-muted-foreground">Ruta anterior: {pathAnterior}</p>}
                {puedeAutomatizar && (
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Checkbox checked={pathManual} onCheckedChange={(checked) => setPathManual(checked === true)} />
                    Editar la ruta manualmente
                  </label>
                )}
              </div>
              <div className="space-y-2 sm:col-span-2"><Label htmlFor="editar-ruta-componente">Componente</Label><ComponenteSelect id="editar-ruta-componente" value={form.component} onChange={(name) => cambiar('component', name)} componentes={componentes} disabled={bloqueado} /></div>
              {!ocultarHerencia && <div className="space-y-2 sm:col-span-2"><Label htmlFor="editar-ruta-herencia">Heredar de otra ruta</Label><Select value={form.heredaDeRuta || 'ninguna'} onValueChange={(id) => cambiar('heredaDeRuta', id === 'ninguna' ? '' : id)} disabled={bloqueado}><SelectTrigger id="editar-ruta-herencia"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ninguna">Sin herencia adicional</SelectItem>{rutasHeredables.map((item) => <SelectItem key={resolveRouteApiId(item)} value={resolveRouteApiId(item)}>{item.name} · {item.path}</SelectItem>)}</SelectContent></Select></div>}
              <div className="min-w-0 space-y-2"><Label htmlFor="editar-ruta-icono">Icono</Label><IconoRutaSelect value={form.icon} onChange={(clase) => cambiar('icon', clase)} disabled={bloqueado} /></div>
              <div className="space-y-2"><Label htmlFor="editar-ruta-orden">Orden automático</Label><Input id="editar-ruta-orden" readOnly value={rutaId && form.order > 0 ? form.order : 'Se asigna al guardar'} /><p className="text-xs text-muted-foreground">Consecutivo entre nodos del mismo tipo y padre seleccionado. Al cambiar de nodo se asigna en el nuevo grupo.</p></div>
              {(anteriores.length >= 2 || seleccionAccesos.length > 0) && <div className="space-y-3 rounded-xl border p-4 sm:col-span-2"><Label>Tipos de acceso</Label><div className="flex flex-wrap gap-4">{accesosVisibles.map((item) => <label key={normalizeMongoId(item)} className="flex items-center gap-2 text-sm"><Checkbox checked={form.accessType.includes(normalizeMongoId(item))} disabled={bloqueado || anteriores.length < 2 || item.estadoAcces === false} onCheckedChange={(checked) => cambiar('accessType', checked === true ? [...form.accessType, normalizeMongoId(item)] : form.accessType.filter((id) => id !== normalizeMongoId(item)))} />{item.accessType} · {item.layout}</label>)}</div><p className="text-xs text-muted-foreground">Layout: {seleccionAccesos.map((item) => item.layout).filter(Boolean).join(', ') || 'Resuelto por la configuración de la ruta'}</p></div>}
              <div className="space-y-3 sm:col-span-2">{([
                ['mostrarEnNavbarPublico', 'Mostrar en navbar público', !publico],
                ['mostrarEnSidebar', 'Mostrar en menú lateral', !privado],
                ['mostrarEnMenuUsuario', 'Mostrar en menú de usuario', false],
                ['estadoRuta', 'Ruta activa', !puedeCambiarEstado],
              ] as const).map(([campo, etiqueta, disabled]) => <label key={campo} className="flex items-center gap-2 text-sm"><Checkbox checked={form[campo]} disabled={bloqueado || disabled} onCheckedChange={(checked) => cambiar(campo, checked === true)} />{etiqueta}</label>)}</div>
            </fieldset>
  );
}
