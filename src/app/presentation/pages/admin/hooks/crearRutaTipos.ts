import { type RutaForm } from '../editar-ruta/editarRutaForm';
import { currentCheckoutOwner } from '@/app/utils/checkoutSessionCache';

/** Tipos, constantes y utilidades de CrearRuta, separados del componente y de su hook. */
export const vacio = (): RutaForm => ({ name: '', path: '', component: '', icon: '', order: 0, tipoNodoId: '', padreId: '', heredaDeRuta: '', accessType: [], estadoRuta: true, mostrarEnNavbarPublico: false, mostrarEnSidebar: false, mostrarEnMenuUsuario: false });


export interface Borrador { form: RutaForm; pathManual: boolean }

// Borrador por tipo de nodo: al cerrar el modal (X, Esc o clic fuera) lo escrito se conserva hasta crear la ruta.
// Vive en memoria y en sessionStorage, así que también sobrevive a recargar la página en la misma pestaña.

export const borradores = new Map<string, Borrador>();

// La llave incluye al usuario: otra persona en la misma pestaña no ve el borrador y el autor lo recupera al volver.
export const claveBorrador = (tipoNodoId: string): string =>
  `crear-ruta-borrador:${currentCheckoutOwner()}:${tipoNodoId || 'sin-tipo'}`;


export const leerBorrador = (tipoNodoId: string): Borrador | null => {
  const clave = claveBorrador(tipoNodoId);
  const enMemoria = borradores.get(clave);
  if (enMemoria) return enMemoria;
  try {
    const crudo = window.sessionStorage.getItem(clave);
    const parseado = crudo ? JSON.parse(crudo) as Borrador : null;
    if (parseado?.form && typeof parseado.form === 'object') { borradores.set(clave, parseado); return parseado; }
  } catch { /* sin sessionStorage: solo memoria */ }
  return null;
};


export const guardarBorrador = (tipoNodoId: string, borrador: Borrador | null): void => {
  const clave = claveBorrador(tipoNodoId);
  if (borrador) borradores.set(clave, borrador); else borradores.delete(clave);
  try {
    if (borrador) window.sessionStorage.setItem(clave, JSON.stringify(borrador)); else window.sessionStorage.removeItem(clave);
  } catch { /* cuota o modo privado: el borrador queda en memoria */ }
};


export const formularioSinCambios = (form: RutaForm): boolean =>
  !form.name && !form.path && !form.component && !form.icon && !form.padreId && form.accessType.length === 0 && form.order === 0;

/** Acción independiente: no importa los servicios de edición ni eliminación. */
/** Props de la página de creación de ruta: tipo de nodo inicial y aviso al crear. */

export type CrearRutaProps = { initialTipoNodoId?: string; onCreated?: () => void };
