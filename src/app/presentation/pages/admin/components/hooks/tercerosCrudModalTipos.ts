import { type TerceroAdmin } from '@/app/services/terceroService';

/** Tipos, constantes y utilidades de TercerosCrudModal, separados del componente y de su hook. */
export type Ciudad = { ciudadId: string; nombre: string };

export type Departamento = { departamentoId: string; nombre: string; ciudades: Ciudad[] };

export type TipoDocumento = { id: string; codigo: string; nombre: string };

export type Catalogos = { tiposDocumento: TipoDocumento[]; departamentos: Departamento[] };

/**
 * `renderMode: 'editor'` muestra solo el formulario de alta (sin listado), abierto con `prefill`; al guardar llama a
 * `onGuardado` con el tercero creado y cierra con `onOpenChange(false)`. Lo usa el formulario de facturación.
 * EN: 'editor' mode renders only the creation form.
 */
export type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  renderMode?: 'modal' | 'page' | 'editor';
  prefill?: Partial<Draft>;
  onGuardado?: (tercero: TerceroAdmin) => void;
};

export type Draft = Omit<TerceroAdmin, 'iud' | '_id' | 'estado' | 'createdAt' | 'updatedAt'>;


export const vacio: Draft = {
  tipoPersona: 'NATURAL', tipoDocumento: '', numeroDocumento: '', nombreCompleto: '', razonSocial: '', dv: '',
  email: '', telefono: '', direccion: '', ciudad: '', departamento: '', ciudadId: '', departamentoId: '', pais: 'CO',
};

export const idTercero = (item: TerceroAdmin): string => String(item.iud || item._id || '');

export const esEmpresa = (tipo: TipoDocumento): boolean => `${tipo.codigo} ${tipo.nombre}`.toUpperCase().includes('NIT') || tipo.codigo === '31';
