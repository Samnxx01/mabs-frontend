import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { useInventarioRealtime } from '@/app/hooks/inventario/useInventarioRealtime';
import inventarioService, { type InventarioProveedor } from '@/app/services/inventarioService';
import {
  construirPayloadProveedor,
  filtrarProveedores,
  mensajeErrorProveedor,
  validarProveedor,
} from '@/app/services/inventario/proveedoresFormService';
import type { InventarioProveedorDraft } from '@/app/types/inventarioProductosPresentacion';

/**
 * Catálogo de proveedores de compra: carga, búsqueda, alta, edición, borrado y refresco en tiempo real.
 * @returns Estado de la pantalla y sus acciones.
 */
export function useProveedores() {
  const [proveedores, setProveedores] = useState<InventarioProveedor[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [search, setSearch] = useState<string>('');
  const [proveedorResponsabilidades, setProveedorResponsabilidades] = useState<InventarioProveedor | null>(null);
  const [proveedorEditar, setProveedorEditar] = useState<InventarioProveedor | null>(null);
  const [proveedorEliminar, setProveedorEliminar] = useState<InventarioProveedor | null>(null);

  const cargarProveedores = async (): Promise<void> => {
    try {
      setLoading(true);
      const data = await inventarioService.listarProveedoresCompra();
      setProveedores(data);
    } catch (error) {
      console.error('Error cargando proveedores:', error);
      toast.error(mensajeErrorProveedor(error, 'No se pudieron cargar los proveedores.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    void cargarProveedores();
  }, []);
  // Altas y cambios de proveedores hechos en otra sesión: se actualiza la lista sin mostrar la carga.
  useInventarioRealtime(async (evento) => {
    if (!(evento.scopes || []).includes('proveedores')) return;
    await inventarioService.listarProveedoresCompra().then(setProveedores).catch(() => undefined);
  });

  const proveedoresFiltrados = useMemo(() => filtrarProveedores(proveedores, search), [proveedores, search]);

  const guardarProveedor = async (draft: InventarioProveedorDraft): Promise<void> => {
    const errorValidacion = validarProveedor(draft);
    if (errorValidacion) {
      toast.error(errorValidacion);
      return;
    }

    try {
      setSaving(true);
      const created = await inventarioService.crearProveedorCompra(construirPayloadProveedor(draft));
      setProveedores((prev) => [...prev, created].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));
      setModalOpen(false);
      toast.success('Proveedor registrado.');
    } catch (error) {
      console.error('Error creando proveedor:', error);
      toast.error(mensajeErrorProveedor(error, 'No se pudo registrar el proveedor.'));
    } finally {
      setSaving(false);
    }
  };

  const actualizarProveedor = async (draft: InventarioProveedorDraft): Promise<void> => {
    if (!proveedorEditar?._id) return;
    try {
      setSaving(true);
      const updated = await inventarioService.actualizarProveedorCompra(proveedorEditar._id, construirPayloadProveedor(draft));
      setProveedores((prev) => prev.map((item) => item._id === updated._id ? updated : item));
      setProveedorEditar(null);
      toast.success('Proveedor actualizado.');
    } catch (error) {
      toast.error(mensajeErrorProveedor(error, 'No se pudo actualizar el proveedor.'));
    } finally { setSaving(false); }
  };

  const eliminarProveedor = async (): Promise<void> => {
    if (!proveedorEliminar?._id) return;
    try {
      setSaving(true);
      await inventarioService.eliminarProveedorCompra(proveedorEliminar._id);
      setProveedores((prev) => prev.filter((item) => item._id !== proveedorEliminar._id));
      setProveedorEliminar(null);
      toast.success('Proveedor eliminado.');
    } catch (error) {
      toast.error(mensajeErrorProveedor(error, 'No se pudo eliminar el proveedor.'));
    } finally { setSaving(false); }
  };

  return {
    proveedores, proveedoresFiltrados, loading, saving, modalOpen, setModalOpen, search, setSearch,
    proveedorResponsabilidades, setProveedorResponsabilidades,
    proveedorEditar, setProveedorEditar, proveedorEliminar, setProveedorEliminar,
    cargarProveedores, guardarProveedor, actualizarProveedor, eliminarProveedor,
  };
}
