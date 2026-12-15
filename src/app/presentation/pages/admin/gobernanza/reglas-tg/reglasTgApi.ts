// Compatibilidad: el cliente HTTP reside en la capa de servicios.
export { listarTenantGlobalesTg, listarReglasTg, obtenerCatalogoTg, crearReglaTg, actualizarReglaTg, desactivarReglaTg, eliminarReglaTg } from '@/app/services/gobernanza/reglasTgService';
export type { TenantGlobalOpcion, VistaTg, AccionTg, ReglaTg, CatalogoTg, CuerpoReglaTg } from '@/app/services/gobernanza/reglasTgService';
