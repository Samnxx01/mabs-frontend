/**
 * Punto de entrada de ruta — delega al módulo subacciones-permisos.
 *
 * Para mostrarla en el menú, registrar en rutaSeguridad una vista admin con `component: 'PermisosSubaccionesRol'`
 * (por ejemplo `/admin/seguridad/permisos-subacciones`). La resolución del componente es por nombre de archivo.
 */
export { default } from '@/app/modules/subacciones-permisos/pages/PermisosSubaccionesRolPage';
