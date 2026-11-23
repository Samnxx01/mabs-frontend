import { type EstadoOrdenCompraConfig, type TipoEstadoInventarioDominio } from '@/app/services/inventarioService';

/** Tipos, constantes y utilidades de InventarioEstadoOrdenCompraConfigModal, separados del componente y de su hook. */
export const blankDraft = (): EstadoOrdenCompraConfig => ({
  codigo: '',
  nombre: '',
  descripcion: '',
  orden: 1,
  activo: true,
  esEstadoInicial: false,
  permiteEditarOrden: false,
  permiteConfirmarOrden: false,
  estadoDestinoConfirmacion: '',
  permiteComprobanteEntrada: false,
  generaComprobanteContable: false,
  aplicaKardex: false,
  causalIds: [],
});


export type InventarioEstadoOrdenCompraConfigModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved?: (estados: EstadoOrdenCompraConfig[]) => void;
  dominio?: TipoEstadoInventarioDominio;
  title?: string;
  description?: string;
};
