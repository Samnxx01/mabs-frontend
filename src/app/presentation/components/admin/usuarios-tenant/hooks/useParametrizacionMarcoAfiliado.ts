import { useCallback, useEffect, useState } from 'react';
import { contarUsuariosPermisosClientePendientes } from '@/app/services/tenantUsuariosService';
import { useMarcoPermisosParametrizacion } from '@/app/modules/afiliado-permisos/hooks/useMarcoPermisosParametrizacion';
import { MARCO_AFILIADO_CODIGO } from '@/app/modules/afiliado-permisos/constants/catalog-filters';

/**
 * Estado del diálogo de parametrización del marco: marco activo, usuarios pendientes y sus acciones.
 * @param open Al abrir se recargan el marco y el conteo de pendientes.
 */
export function useParametrizacionMarcoAfiliado(open: boolean) {
  const vm = useMarcoPermisosParametrizacion();
  const [pendientesCount, setPendientesCount] = useState(0);
  const [politicasModalOpen, setPoliticasModalOpen] = useState(false);

  // Con promesas (no async/await): el setState queda dentro de un callback y no cuenta como síncrono en el efecto.
  const cargarPendientes = useCallback(
    () => contarUsuariosPermisosClientePendientes().then(setPendientesCount),
    [],
  );

  useEffect(() => {
    if (!open) return;
    void vm.cargar();
    void cargarPendientes();
  }, [open, cargarPendientes]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleSincronizarLote = async () => {
    await vm.sincronizarLote();
    await cargarPendientes();
  };

  const handleGuardar = async () => {
    await vm.guardar();
    await cargarPendientes();
  };

  return {
    vm,
    pendientesCount,
    politicasModalOpen,
    setPoliticasModalOpen,
    handleSincronizarLote,
    handleGuardar,
    codigoMarco: vm.rolSeleccionado?.codigo ?? vm.marcoActivo?.codigo ?? MARCO_AFILIADO_CODIGO,
    nombreRol: vm.rolSeleccionado?.rol ?? 'CLIENTE',
    politicasRuntimeIds: (vm.marcoActivo as { politicasRuntimeIds?: string[] } | null)?.politicasRuntimeIds ?? [],
  };
}
