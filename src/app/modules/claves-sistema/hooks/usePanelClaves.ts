import { toast } from 'sonner';
import { mensajeVisible } from '@/app/modules/parametrizacion-sistema/utils/mensajeError';
import { useConfirmacion } from '@/app/modules/parametrizacion-sistema/components/DialogoConfirmacion';
import { useClavesSistema } from './useClavesSistema';

/**
 * Acciones del panel de claves: ejecuta cada operación avisando el resultado con toasts,
 * pide confirmación para quitar o sincronizar y aplica el estado en bloque.
 * El componente `PanelClaves` solo pinta JSX con lo que devuelve este hook.
 */
export function usePanelClaves() {
  const vm = useClavesSistema();
  const confirmacion = useConfirmacion();

  /** Ejecuta una operación y avisa éxito o el mensaje visible del error. */
  const ejecutar = async (accion: () => Promise<void>, exito: string) => {
    try {
      await accion();
      toast.success(exito);
    } catch (e) {
      toast.error(mensajeVisible(e, 'No se pudo completar la operación.'));
    }
  };

  /** Pide confirmación y quita la clave de la colección (el backend vuelve a leerla del .env). */
  const quitar = (nombre: string) => confirmacion.pedir({
    titulo: 'Quitar clave de la colección',
    descripcion: 'El backend volverá a leerla del .env. El valor guardado no se puede recuperar.',
    elementos: [nombre],
    textoConfirmar: 'Quitar',
    peligro: true,
    accion: () => ejecutar(() => vm.quitar(nombre), `${nombre} quitada.`),
  });

  /** Pide confirmación y copia a la colección los valores pendientes del .env. */
  const sincronizar = () => confirmacion.pedir({
    titulo: 'Sincronizar claves desde el .env',
    descripcion: `Se copiarán ${vm.deClaves.estado?.pendientes.length ?? 0} valor(es) a las claves del sistema, cifrados. Los ya parametrizados no se tocan.`,
    elementos: vm.deClaves.estado?.pendientes,
    aviso: 'Quedan inactivas hasta que las actives. Repetirla es exclusivo del DIOS raíz.',
    textoConfirmar: 'Sincronizar',
    accion: async () => {
      try {
        toast.success(`${await vm.deClaves.sincronizar()} valor(es) sincronizados.`);
        void vm.recargar();
      } catch (e) {
        toast.error(mensajeVisible(e, 'No se pudo sincronizar.'));
      }
    },
  });

  /** Activa o desactiva lo marcado y avisa cuántas cambiaron y cuáles fallaron. */
  const cambiarEnBloque = async (estado: boolean) => {
    try {
      const resultado = await vm.seleccion.aplicar(estado);
      const hechas = resultado.cambiadas?.length ?? 0;
      const fallidas = resultado.fallidas?.length ?? 0;
      if (hechas) toast.success(`${hechas} clave(s) ${estado ? 'activadas' : 'desactivadas'}.`);
      if (fallidas) toast.error(`${fallidas} clave(s) no se pudieron cambiar.`);
    } catch (e) {
      toast.error(mensajeVisible(e, 'No se pudo cambiar el estado.'));
    }
  };

  /** Clave que se está editando en el modal (si hay alguna). */
  const enEdicion = vm.claves.find((clave) => clave.nombre === vm.editando);

  return { vm, confirmacion, ejecutar, quitar, sincronizar, cambiarEnBloque, enEdicion };
}
