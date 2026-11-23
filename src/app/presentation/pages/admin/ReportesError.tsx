/**
 * Punto de entrada de ruta — delega al módulo reportes-error.
 *
 * Para mostrarla en el menú, registrar en rutaSeguridad una vista admin con `component: 'ReportesError'`
 * y path `/admin/reportes-error` (el backend autoriza el listado y el cambio de estado por esa vista). La
 * resolución del componente es por nombre de archivo.
 */
export { default } from '@/app/modules/reportes-error/pages/ReportesErrorPage';
