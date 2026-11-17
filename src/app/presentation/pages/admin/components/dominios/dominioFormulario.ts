import type { Dominio } from '@/app/services/contenedorParametrizacionService';

export const dominioId = (dominio: Dominio): string => String(dominio.iud || dominio._id || '').trim();

/** Precarga un registro completo sin conservar valores del dominio seleccionado antes. */
export const dominioAFormulario = (dominio: Dominio): Record<string, string> => ({
  id: dominioId(dominio), etiquetas: dominio.etiquetas || '', dominio: dominio.dominio || '',
  proovedor: dominio.proovedor || '',
  estadoDominio: typeof dominio.estadoDominio === 'boolean' ? String(dominio.estadoDominio) : '',
});
