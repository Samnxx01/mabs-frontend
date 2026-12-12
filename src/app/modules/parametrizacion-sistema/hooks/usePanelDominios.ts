/**
 * Búsqueda y acciones del panel de dominios: sincronizar, eliminar, activar y guardar.
 */
import { useState } from 'react';
import { toast } from 'sonner';
import { mensajeVisible } from '../utils/mensajeError';
import { construirListadoDominios, nombreDeParametro } from '../utils/dominiosVista';
import { PREFIJO_PARAMETRO, type Dominio, type VistaDominios } from '../types/parametrizacion.types';
import type { Confirmacion } from '../components/DialogoConfirmacion';
import { useDominiosParametros } from './useDominiosParametros';

/** Ejecuta la acción y avisa su resultado con un toast. */
const avisar = async (accion: () => Promise<unknown>, exito: string) => {
  try {
    await accion();
    toast.success(exito);
  } catch (e) {
    toast.error(mensajeVisible(e, 'No se pudo completar la operación.'));
  }
};

/**
 * @param vista Pestaña activa.
 * @param pedir Abre el modal de confirmación.
 */
export function usePanelDominios(vista: VistaDominios, pedir: (datos: Confirmacion) => void) {
  const vm = useDominiosParametros();
  const [busqueda, setBusqueda] = useState('');

  const listado = construirListadoDominios(vm.dominios, vm.sincronizacion.estado?.parametros ?? [], vista, busqueda);

  const sincronizar = () => pedir({
    titulo: 'Sincronizar URLs desde el .env',
    descripcion: `Se copiarán ${vm.sincronizacion.estado?.pendientes.length ?? 0} URL(s) a apisdominios. Las ya parametrizadas no se tocan.`,
    elementos: vm.sincronizacion.estado?.pendientes,
    aviso: 'Quedan inactivas hasta que las actives. Repetirla es exclusivo del DIOS raíz.',
    textoConfirmar: 'Sincronizar',
    accion: () => avisar(async () => {
      await vm.sincronizacion.sincronizar();
      await vm.recargar();
    }, 'URLs sincronizadas. Quedan inactivas hasta que las actives.'),
  });

  const eliminar = (fila: Dominio) => pedir({
    titulo: 'Eliminar registro',
    descripcion: 'Según tu alcance, el registro se borra o se desactiva.',
    elementos: [String(fila.etiquetas ?? '-')],
    textoConfirmar: 'Eliminar',
    peligro: true,
    accion: () => avisar(() => vm.eliminar(fila), 'Registro eliminado o desactivado.'),
  });

  const usarProduccion = (fila: Dominio) => pedir({
    titulo: 'Usar URL de producción',
    descripcion: 'El valor actual del registro se reemplaza por la URL de producción del servidor.',
    elementos: [String(fila.etiquetas ?? '-')],
    textoConfirmar: 'Reemplazar',
    accion: () => avisar(() => vm.sincronizarProduccion(fila), 'Sincronizado con producción.'),
  });

  /** Indica si el parámetro sin registro puede crearse con el valor del .env. */
  const puedeActivarDesdeEntorno = (etiqueta: string) =>
    Boolean(vm.sincronizacion.estado?.pendientes.includes(nombreDeParametro(etiqueta)));

  return {
    vm,
    busqueda,
    setBusqueda,
    ...listado,
    sincronizar,
    eliminar,
    usarProduccion,
    puedeActivarDesdeEntorno,
    crear: () => vm.nuevo(vista === 'parametros' ? PREFIJO_PARAMETRO : ''),
    guardar: () => void avisar(vm.guardar, 'Registro guardado.'),
    alternarEstado: (fila: Dominio, activo: boolean) =>
      void avisar(() => vm.cambiarEstado(fila, !activo), activo ? 'Desactivado.' : 'Activado.'),
    activarDesdeEntorno: (etiqueta: string) =>
      void avisar(() => vm.activarDesdeEntorno(nombreDeParametro(etiqueta)), 'Creado y activado desde el .env.'),
  };
}
