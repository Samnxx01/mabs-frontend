/**
 * Punto de entrada de ruta — delega al módulo parametrizacion-sistema.
 *
 * Para mostrarla en el menú, registrar en rutaSeguridad una vista admin con `component: 'ParametrizacionSistema'` y path
 * `/admin/parametrizacion-sistema`. La resolución del componente es por nombre de archivo.
 */
export { default } from '@/app/modules/parametrizacion-sistema/pages/ParametrizacionSistemaPage';
