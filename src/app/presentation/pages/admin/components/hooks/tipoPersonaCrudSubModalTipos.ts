import { type TipoPersonaAdmin } from '@/app/services/tipoPersonaService';

/** Tipos, constantes y utilidades de TipoPersonaCrudSubModal, separados del componente y de su hook. */
export type TipoPersonaSeleccionado = { id: string; codigo: string; nombre: string };


export type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect?: (tipo: TipoPersonaSeleccionado) => void;
};


export type Draft = { codigo: string; nombre: string; descripcion: string; codigoDian: string };


export const vacio: Draft = { codigo: '', nombre: '', descripcion: '', codigoDian: '' };


export const idTipoPersona = (item: TipoPersonaAdmin): string => String(item.iud || item._id || '');


export const aSeleccion = (item: TipoPersonaAdmin): TipoPersonaSeleccionado => ({
  id: idTipoPersona(item),
  codigo: item.codigo,
  nombre: item.nombre,
});
