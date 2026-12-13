/** @module Estado, efectos y feedback de SectorIndustriaEmpresa. Delega reglas y persistencia al servicio de dominio. */
import { cargarSectorExistente, cargarPerfilesSector, guardarSectorEmpresa, prepararEdicionSector, eliminarSectorEmpresa, permisosSector, type SectorEmpresa } from '@/app/services/admin/sectorIndustriaDominioService';
import React, { useCallback, useEffect, useState } from 'react';
import { useCorporativoRealtime } from '@/app/realtime/useCorporativoRealtime';
import { toast } from 'react-toastify';
interface RepresentanteLegal {
  nombre_representante_legal: string;
  cargo_representante_legal: string;
}
interface TipoSociedad {
  nombre: string;
  descripcion: string;
}
interface RegisUsuario {
  correo: string;
  rol: string;
}
interface PerfilEmpresa {
  _id: string;
  razon_social: string;
  estado: boolean;
  represeLegaEmpresa: RepresentanteLegal;
  tipo_sociedad: TipoSociedad;
  direccion_empresa_relacion?: Record<string, unknown>;
  regisUsuario: RegisUsuario;
}

export function useSectorIndustriaEmpresa() {

  const [perfiles, setPerfiles] = useState<PerfilEmpresa[]>([]);
  const [sectorExistente, setSectorExistente] = useState<SectorEmpresa | null>(null);
  // Nace en true porque los perfiles se leen al montar.
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ sector_empresarial: '', numero_empleados: '' });
  const [formLoading, setFormLoading] = useState(false);
  const [editando, setEditando] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // 🔍 CARGAR SECTOR EXISTENTE
  const fetchSectorEmpresarial = useCallback((): Promise<void> => cargarSectorExistente()
    .then((sector) => { setSectorExistente(sector); })
    .catch(() => { setSectorExistente(null); }), []);

  // 🔍 CARGAR PERFILES CORPORATIVOS (Tipos de Sociedad)
  const leerPerfiles = useCallback((): Promise<void> => cargarPerfilesSector()
    .then((lista) => { setPerfiles(lista); })
    .catch(() => {
      toast.error('Error al cargar información corporativa');
      setPerfiles([]);
    })
    .finally(() => { setLoading(false); }), []);

  /** Relee los perfiles mostrando la carga. */
  const fetchPerfiles = async () => {
    setLoading(true);
    await leerPerfiles();
  };

  useEffect(() => {
    void fetchSectorEmpresarial();
    void leerPerfiles();
  }, [fetchSectorEmpresarial, leerPerfiles]);

  useCorporativoRealtime(() => fetchSectorEmpresarial(), ['sectores']);

  const handleFormChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setFormLoading(true);
    try {
      const resultado = await guardarSectorEmpresa(form, editando, sectorExistente);
      toast.success(resultado === 'actualizado' ? 'Sector empresarial actualizado correctamente' : 'Sector empresarial registrado correctamente');

      setForm({ sector_empresarial: '', numero_empleados: '' });
      setEditando(false);

      await fetchSectorEmpresarial();
      await fetchPerfiles();
    } catch (err: unknown) {
      if ((err as { message?: string } | null)?.message?.includes('Ya tienes registrado')) {
        toast.error('Ya tienes un sector empresarial registrado');
        await fetchSectorEmpresarial();
      } else {
        toast.error((err as { message?: string } | null)?.message || 'Error al guardar sector empresarial');
      }
    } finally {
      setFormLoading(false);
    }
  };

  const iniciarEdicion = () => {
    if (!sectorExistente) return;
    try { setForm(prepararEdicionSector(sectorExistente)); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Error al preparar la edicion'); return; }
    setEditando(true);
  };

  const cancelarEdicion = () => {
    setForm({ sector_empresarial: '', numero_empleados: '' });
    setEditando(false);
  };

  const handleEliminar = async () => {
    if (!sectorExistente) return;
    if (!permisosSector(sectorExistente).eliminar) {
      toast.error('No tienes permiso para eliminar este sector');
      return;
    }
    if (!window.confirm(`¿Eliminar el sector "${sectorExistente.sector_empresarial}"? Esta acción lo desactiva de forma lógica.`)) return;

    setDeleteLoading(true);
    try {
      await eliminarSectorEmpresa(sectorExistente);
      toast.success('Sector empresarial eliminado correctamente');
      setSectorExistente(null);
      setForm({ sector_empresarial: '', numero_empleados: '' });
      setEditando(false);
      await fetchPerfiles();
    } catch (err: unknown) {
      toast.error((err as { message?: string } | null)?.message || 'Error al eliminar el sector empresarial');
    } finally {
      setDeleteLoading(false);
    }
  };

  const yaExisteSector = !!sectorExistente;

  
  return {
    perfiles,
    sectorExistente,
    loading,
    form,
    formLoading,
    editando,
    deleteLoading,
    handleFormChange,
    handleFormSubmit,
    iniciarEdicion,
    cancelarEdicion,
    handleEliminar,
    yaExisteSector,
  };
}
