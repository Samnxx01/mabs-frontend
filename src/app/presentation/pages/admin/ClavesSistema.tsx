/**
 * Punto de entrada de ruta — delega al módulo claves-sistema.
 *
 * Para mostrarla en el menú, registrar en rutaSeguridad una vista admin con `component: 'ClavesSistema'` y path
 * `/admin/claves-sistema`. La resolución del componente es por nombre de archivo.
 */
export { default } from '@/app/modules/claves-sistema/pages/ClavesSistemaPage';
