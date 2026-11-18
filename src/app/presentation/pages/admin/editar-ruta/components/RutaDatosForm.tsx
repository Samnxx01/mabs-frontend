import { useMemo, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { Route, TipoNodoRuta, AccessTypeOption } from '@/app/services/routesService';
import { normalizeMongoId, resolveRouteApiId } from '@/app/utils/normalizeMongoId';
import { getAvailableComponents } from '@/app/router/componentRegistry';
import ComponenteSelect from './ComponenteSelect';
import IconoRutaSelect from './IconoRutaSelect';
import { cadenaRuta, esPadrePermitido, tipoDeRuta, type RutaForm } from '../editarRutaForm';

interface Props {
  form: RutaForm; onChange: (form: RutaForm) => void;
  rutas: Route[]; tipos: TipoNodoRuta[]; accesos: AccessTypeOption[];
  rutaId?: string; bloqueado?: boolean; puedeCambiarEstado?: boolean;
  /** Al crear: la ruta se arma sola como path del padre (suite/módulo) + nombre en formato slug. */
  pathAutomatico?: boolean;
  /** Oculta «Heredar de otra ruta» (al crear no se usa; el editor de rutas existentes lo conserva). */
  ocultarHerencia?: boolean;
  /** Estado de «Editar la ruta manualmente» controlado desde fuera (para conservarlo en el borrador). */
  pathManual?: boolean;
  onPathManualChange?: (manual: boolean) => void;
}

/** «Generador Enlace» → «generador-enlace»: sin tildes, en minúsculas y solo letras, números y guiones. */
export const slugRuta = (texto: string): string => texto
  .normalize('NFD').replace(/[̀-ͯ]/g, '')
  .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** Path completo del nodo: el del padre más el segmento propio. Vacío mientras falte el padre o el nombre. */
export const pathDesdePadre = (padre: Route | undefined, nombre: string): string => {
  const segmento = slugRuta(nombre);
  const base = String(padre?.path || '').replace(/\/+$/, '');
  return base && segmento ? `${base}/${segmento}` : '';
};

/** Campos compartidos; cada acci?n conserva su propio componente y su API de escritura. */
export default function RutaDatosForm({ form, onChange, rutas, tipos, accesos, rutaId = '', bloqueado = false, puedeCambiarEstado = true, pathAutomatico = false, ocultarHerencia = false, pathManual: pathManualExterno, onPathManualChange }: Props) {
  const [pathManualLocal, setPathManualLocal] = useState(false);
  const pathManual = pathManualExterno ?? pathManualLocal;
  const setPathManual = (manual: boolean): void => { setPathManualLocal(manual); onPathManualChange?.(manual); };
  const componentes = useMemo(() => [...new Set(getAvailableComponents())].sort(), []);
  const tipo = tipos.find((item) => normalizeMongoId(item) === form?.tipoNodoId);
  const ordenes = [...new Set(tipos.map((item) => item.order))].sort((a, b) => a - b);
  const anteriores = ordenes.filter((order) => tipo && order < tipo.order);
  // Una suite (raíz) no tiene padre de donde heredar el path: ahí se escribe a mano.
  const esRaiz = anteriores.length === 0;
  const automatico = pathAutomatico && !pathManual && !esRaiz;
  const cadena = form ? cadenaRuta(form.padreId, rutas) : [];
  const seleccionAccesos = accesos.filter((item) => form?.accessType.includes(normalizeMongoId(item)));
  const publico = seleccionAccesos.some((item) => item.accessType === 'PUBLIC');
  const privado = seleccionAccesos.some((item) => item.accessType === 'PRIVATE');
  // En modo automático el path se recalcula al cambiar el nombre o el padre (suite → módulo → formulario).
  const conPath = (siguiente: RutaForm): RutaForm => {
    if (!automatico) return siguiente;
    const padre = rutas.find((item) => resolveRouteApiId(item) === siguiente.padreId);
    return { ...siguiente, path: pathDesdePadre(padre, siguiente.name) };
  };
  const cambiar = <K extends keyof RutaForm>(campo: K, value: RutaForm[K]) => {
    const siguiente = {
      ...form, [campo]: value,
      ...(campo === 'mostrarEnNavbarPublico' && value === true && !(publico && privado) ? { mostrarEnSidebar: false } : {}),
      ...(campo === 'mostrarEnSidebar' && value === true && !(publico && privado) ? { mostrarEnNavbarPublico: false } : {}),
    };
    onChange(campo === 'name' || campo === 'padreId' ? conPath(siguiente) : siguiente);
  };
  return (
            <fieldset disabled={bloqueado} className="grid min-w-0 gap-4 sm:grid-cols-2">
              <div className="space-y-2"><Label htmlFor="editar-ruta-tipo">Tipo de nodo</Label><Select value={form.tipoNodoId} onValueChange={(id) => onChange(conPath({ ...form, tipoNodoId: id, padreId: '' }))} disabled={bloqueado}><SelectTrigger id="editar-ruta-tipo"><SelectValue /></SelectTrigger><SelectContent>{tipos.filter((item) => item.estado || normalizeMongoId(item) === form.tipoNodoId).sort((a, b) => a.order - b.order).map((item) => <SelectItem key={normalizeMongoId(item)} value={normalizeMongoId(item)}>{item.nombre || item.codigo}</SelectItem>)}</SelectContent></Select></div>
              {anteriores.map((order, indice) => {
                const padreAnterior = indice > 0 ? cadena.find((item) => tipoDeRuta(item, tipos)?.order === anteriores[indice - 1]) : null;
                const elegido = cadena.find((item) => tipoDeRuta(item, tipos)?.order === order);
                const opciones = rutas.filter((item) => tipoDeRuta(item, tipos)?.order === order && esPadrePermitido(item, rutaId, rutas)
                  && (indice === 0 || (padreAnterior && normalizeMongoId(item.padreId) === resolveRouteApiId(padreAnterior))));
                return <div key={order} className="space-y-2"><Label>{tipos.find((item) => item.order === order)?.nombre || 'Nodo padre'}</Label><Select value={elegido ? resolveRouteApiId(elegido) : ''} onValueChange={(id) => cambiar('padreId', id)} disabled={bloqueado || (indice > 0 && !padreAnterior)}><SelectTrigger aria-label={`Seleccionar ${tipos.find((item) => item.order === order)?.nombre || 'padre'}`}><SelectValue placeholder="Selecciona un nodo" /></SelectTrigger><SelectContent>{opciones.map((item) => <SelectItem key={resolveRouteApiId(item)} value={resolveRouteApiId(item)}>{item.name}</SelectItem>)}</SelectContent></Select></div>;
              })}
              <div className="space-y-2"><Label htmlFor="editar-ruta-nombre">Nombre</Label><Input id="editar-ruta-nombre" required value={form.name} onChange={(e) => cambiar('name', e.target.value)} /></div>
              <div className="space-y-2">
                <Label htmlFor="editar-ruta-path">Ruta</Label>
                <Input id="editar-ruta-path" required value={form.path} readOnly={automatico}
                  placeholder={automatico ? 'Se arma con la suite, el módulo y el nombre' : undefined}
                  onChange={(e) => cambiar('path', e.target.value)} />
                {pathAutomatico && !esRaiz && (
                  <label className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Checkbox checked={pathManual} onCheckedChange={(checked) => setPathManual(checked === true)} />
                    Editar la ruta manualmente
                  </label>
                )}
              </div>
              <div className="space-y-2 sm:col-span-2"><Label htmlFor="editar-ruta-componente">Componente</Label><ComponenteSelect id="editar-ruta-componente" value={form.component} onChange={(name) => cambiar('component', name)} componentes={componentes} disabled={bloqueado} /></div>
              {!ocultarHerencia && <div className="space-y-2 sm:col-span-2"><Label htmlFor="editar-ruta-herencia">Heredar de otra ruta</Label><Select value={form.heredaDeRuta || 'ninguna'} onValueChange={(id) => cambiar('heredaDeRuta', id === 'ninguna' ? '' : id)} disabled={bloqueado}><SelectTrigger id="editar-ruta-herencia"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ninguna">Sin herencia adicional</SelectItem>{rutas.filter((item) => resolveRouteApiId(item) !== rutaId).map((item) => <SelectItem key={resolveRouteApiId(item)} value={resolveRouteApiId(item)}>{item.name} · {item.path}</SelectItem>)}</SelectContent></Select></div>}
              <div className="min-w-0 space-y-2"><Label htmlFor="editar-ruta-icono">Icono</Label><IconoRutaSelect value={form.icon} onChange={(clase) => cambiar('icon', clase)} disabled={bloqueado} /></div>
              <div className="space-y-2"><Label htmlFor="editar-ruta-orden">Orden</Label><Input id="editar-ruta-orden" type="number" min={0} step={1} value={form.order} onChange={(e) => cambiar('order', Number(e.target.value))} /></div>
              {anteriores.length >= 2 && <div className="space-y-3 rounded-xl border p-4 sm:col-span-2"><Label>Tipos de acceso</Label><div className="flex flex-wrap gap-4">{accesos.filter((item) => item.estadoAcces !== false || form.accessType.includes(normalizeMongoId(item))).map((item) => <label key={normalizeMongoId(item)} className="flex items-center gap-2 text-sm"><Checkbox checked={form.accessType.includes(normalizeMongoId(item))} disabled={bloqueado || item.estadoAcces === false} onCheckedChange={(checked) => cambiar('accessType', checked === true ? [...form.accessType, normalizeMongoId(item)] : form.accessType.filter((id) => id !== normalizeMongoId(item)))} />{item.accessType} · {item.layout}</label>)}</div><p className="text-xs text-muted-foreground">Layout: {seleccionAccesos.map((item) => item.layout).filter(Boolean).join(', ') || 'Resuelto por la configuración de la ruta'}</p></div>}
              <div className="space-y-3 sm:col-span-2">{([
                ['mostrarEnNavbarPublico', 'Mostrar en navbar público', !publico],
                ['mostrarEnSidebar', 'Mostrar en menú lateral', !privado],
                ['mostrarEnMenuUsuario', 'Mostrar en menú de usuario', false],
                ['estadoRuta', 'Ruta activa', !puedeCambiarEstado],
              ] as const).map(([campo, etiqueta, disabled]) => <label key={campo} className="flex items-center gap-2 text-sm"><Checkbox checked={form[campo]} disabled={bloqueado || disabled} onCheckedChange={(checked) => cambiar(campo, checked === true)} />{etiqueta}</label>)}</div>
            </fieldset>
  );
}
