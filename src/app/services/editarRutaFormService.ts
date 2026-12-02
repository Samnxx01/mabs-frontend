import type { Route, TipoNodoRuta, UpdateRouteDto, AccessTypeOption } from '@/app/services/routesService';
import { normalizeMongoId, normalizeMongoIdList, resolveRouteApiId } from '@/app/utils/normalizeMongoId';

export interface RutaForm {
  name: string; path: string; component: string; icon: string; order: number;
  tipoNodoId: string; padreId: string; heredaDeRuta: string; accessType: string[];
  estadoRuta: boolean; mostrarEnNavbarPublico: boolean; mostrarEnSidebar: boolean; mostrarEnMenuUsuario: boolean;
}

export function tipoDeRuta(ruta: Route, tipos: TipoNodoRuta[]): TipoNodoRuta | undefined {
  return tipos.find((tipo) => normalizeMongoId(tipo) === normalizeMongoId(ruta.tipoNodoId))
    || tipos.find((tipo) => tipo.codigo.toUpperCase() === String(ruta.tipoNodo || '').toUpperCase());
}

export function rutaAFormulario(ruta: Route, tipos: TipoNodoRuta[]): RutaForm {
  return {
    name: ruta.name || '', path: ruta.path || '', component: ruta.component || '', icon: ruta.icon || '', order: Number(ruta.order || 0),
    tipoNodoId: normalizeMongoId(tipoDeRuta(ruta, tipos)), padreId: normalizeMongoId(ruta.padreId), heredaDeRuta: normalizeMongoId(ruta.heredaDeRuta),
    accessType: normalizeMongoIdList(ruta.accessType), estadoRuta: ruta.estadoRuta !== false,
    mostrarEnNavbarPublico: ruta.mostrarEnNavbarPublico === true, mostrarEnSidebar: ruta.mostrarEnSidebar === true,
    mostrarEnMenuUsuario: ruta.mostrarEnMenuUsuario === true,
  };
}

export function cadenaRuta(id: string, rutas: Route[]): Route[] {
  const porId = new Map(rutas.map((ruta) => [resolveRouteApiId(ruta), ruta]));
  const vistos = new Set<string>();
  const cadena: Route[] = [];
  let actual = porId.get(id);
  while (actual && !vistos.has(resolveRouteApiId(actual))) {
    vistos.add(resolveRouteApiId(actual)); cadena.unshift(actual);
    actual = porId.get(normalizeMongoId(actual.padreId));
  }
  return cadena;
}

export function esPadrePermitido(candidato: Route, rutaId: string, rutas: Route[]): boolean {
  return !cadenaRuta(resolveRouteApiId(candidato), rutas).some((ruta) => resolveRouteApiId(ruta) === rutaId);
}

/** Envía solo cambios; no reemplaza roles, permisos, asignaciones ni vínculos no editados. */
export function cambiosRuta(form: RutaForm, original: RutaForm): UpdateRouteDto {
  const result: Record<string, unknown> = {};
  for (const campo of ['name', 'path', 'component', 'icon'] as const) {
    const value = form[campo].trim();
    if (value !== original[campo].trim()) result[campo] = campo === 'icon' ? value || null : value;
  }
  for (const campo of ['order', 'estadoRuta', 'mostrarEnNavbarPublico', 'mostrarEnSidebar', 'mostrarEnMenuUsuario'] as const) {
    if (form[campo] !== original[campo]) result[campo] = form[campo];
  }
  for (const campo of ['tipoNodoId', 'padreId', 'heredaDeRuta'] as const) {
    if (form[campo] !== original[campo]) result[campo] = form[campo] || null;
  }
  if (JSON.stringify([...form.accessType].sort()) !== JSON.stringify([...original.accessType].sort())) result.accessType = form.accessType;
  return result as UpdateRouteDto;
}

export function validarRutaForm(form: RutaForm, rutaId: string, rutas: Route[], tipos: TipoNodoRuta[], accesos: AccessTypeOption[]): string | null {
  if (!form.name.trim()) return 'Escribe el nombre de la ruta.';
  if (!form.path.startsWith('/') || /[?#\s]/.test(form.path)) return 'La ruta debe empezar por / y no contener espacios, query ni fragmentos.';
  if (!Number.isInteger(form.order) || form.order < 0) return 'El orden debe ser un entero igual o mayor que cero.';
  const seleccionados = accesos.filter((item) => form.accessType.includes(normalizeMongoId(item)));
  const hibrido = seleccionados.some((item) => item.accessType === 'PUBLIC') && seleccionados.some((item) => item.accessType === 'PRIVATE');
  if (form.mostrarEnNavbarPublico && form.mostrarEnSidebar && !hibrido) return 'Elige navbar público o menú lateral para esta ruta.';
  const tipo = tipos.find((item) => normalizeMongoId(item) === form.tipoNodoId);
  if (!tipo) return 'Selecciona un tipo de nodo válido.';
  const ordenes = [...new Set(tipos.map((item) => item.order))].sort((a, b) => a - b);
  const nivel = ordenes.indexOf(tipo.order);
  if (nivel > 0) {
    const padre = rutas.find((ruta) => resolveRouteApiId(ruta) === form.padreId);
    if (!padre || tipoDeRuta(padre, tipos)?.order !== ordenes[nivel - 1]) return 'Completa la selección del nodo padre correspondiente.';
    if (!esPadrePermitido(padre, rutaId, rutas)) return 'La ruta no puede ser padre de sí misma ni de sus ascendientes.';
  } else if (form.padreId) return 'Un nodo raíz no puede tener padre.';
  if (nivel >= 2 && !form.component.trim()) return 'Selecciona el componente del formulario.';
  if (form.heredaDeRuta && form.heredaDeRuta === rutaId) return 'Una ruta no puede heredar de sí misma.';
  if (nivel >= 2 && !form.accessType.length) return 'Selecciona al menos un tipo de acceso.';
  if (seleccionados.length !== form.accessType.length) return 'Algún tipo de acceso no está disponible. Recarga el editor.';
  return null;
}
