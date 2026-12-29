import { resolveRouteApiId } from '@/app/utils/normalizeMongoId';
import type { RutaForm } from './editarRutaFormService';
import type { Route } from './routesService';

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


/** Tramo propio de un path: el último segmento fijo, junto con los parámetros (`:id`) que le sigan. */
const tramoPropio = (path: string): string => {
  const partes = path.split('/').filter(Boolean);
  let inicio = partes.length - 1;
  while (inicio > 0 && partes[inicio].startsWith(':')) inicio -= 1;
  return partes.slice(Math.max(inicio, 0)).join('/');
};

/**
 * Path de una ruta existente al cambiar de nodo padre: conserva su tramo propio y toma la base del nuevo padre.
 * Con el padre original, o mientras falte elegir padre, devuelve el path guardado.
 */
export const pathAlMover = (original: RutaForm, padre: Route | undefined, padreId: string): string => {
  const base = String(padre?.path || '').replace(/\/+$/, '');
  if (padreId === original.padreId || !base) return original.path;
  const tramo = tramoPropio(original.path) || slugRuta(original.name);
  return tramo ? `${base}/${tramo}` : original.path;
};

/** Path que corresponde al formulario: se arma al crear (sin `original`) o sigue al padre al editar. */
export const pathCalculado = (siguiente: RutaForm, rutas: Route[], original?: RutaForm | null): string => {
  const padre = rutas.find((item) => resolveRouteApiId(item) === siguiente.padreId);
  return original ? pathAlMover(original, padre, siguiente.padreId) : pathDesdePadre(padre, siguiente.name);
};

export function crearCambiosRutaForm(form: RutaForm, rutas: Route[], automatico: boolean, publico: boolean, privado: boolean, onChange: (form: RutaForm) => void, original?: RutaForm | null) {
  const conPath = (siguiente: RutaForm): RutaForm => (
    automatico ? { ...siguiente, path: pathCalculado(siguiente, rutas, original) } : siguiente
  );
  const cambiar = <K extends keyof RutaForm>(campo: K, value: RutaForm[K]) => {
    const siguiente = {
      ...form, [campo]: value,
      ...(campo === 'mostrarEnNavbarPublico' && value === true && !(publico && privado) ? { mostrarEnSidebar: false } : {}),
      ...(campo === 'mostrarEnSidebar' && value === true && !(publico && privado) ? { mostrarEnNavbarPublico: false } : {}),
    };
    // Al editar, corregir el nombre no mueve la ruta: solo cambiar de nodo padre.
    const recalcula = campo === 'padreId' || (campo === 'name' && !original);
    onChange(recalcula ? conPath(siguiente) : siguiente);
  };
  return { conPath, cambiar };
}
