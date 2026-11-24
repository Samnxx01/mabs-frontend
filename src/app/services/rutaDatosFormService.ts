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


export function crearCambiosRutaForm(form: RutaForm, rutas: Route[], automatico: boolean, publico: boolean, privado: boolean, onChange: (form: RutaForm) => void) {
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
  return { conPath, cambiar };
}
