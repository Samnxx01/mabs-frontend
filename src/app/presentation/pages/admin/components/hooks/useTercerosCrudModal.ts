import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import terceroService, { type TerceroAdmin } from '@/app/services/terceroService';
import tipoPersonaService, { type TipoPersonaAdmin } from '@/app/services/tipoPersonaService';
import { type TipoPersonaSeleccionado } from '../TipoPersonaCrudSubModal';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { getCarritoCatalogosFacturacion } from '@/app/services/admin/tercerosCrudModalService';
import { Catalogos, Draft, vacio, idTercero, esEmpresa, Props } from './tercerosCrudModalTipos';

/**
 * Estado, efectos y acciones de TercerosCrudModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useTercerosCrudModal(props: Props) {
  const { open } = props;

  const [rows, setRows] = useState<TerceroAdmin[]>([]);

  const [total, setTotal] = useState(0);

  const [q, setQ] = useState('');

  const [estado, setEstado] = useState('true');

  const [tipoPersonaFiltro, setTipoPersonaFiltro] = useState('');

  const [loading, setLoading] = useState(false);

  const [saving, setSaving] = useState(false);

  const [editorOpen, setEditorOpen] = useState(false);

  const [editando, setEditando] = useState<TerceroAdmin | null>(null);

  // Mientras se edita un registro existente, queda bloqueado para el resto de usuarios.
  const bloqueo = useBloqueoFormulario('TERCERO', editando ? idTercero(editando) : '', editorOpen && Boolean(editando));

  const [draft, setDraft] = useState<Draft>(vacio);

  const [catalogos, setCatalogos] = useState<Catalogos>({ tiposDocumento: [], departamentos: [] });

  const [tiposPersona, setTiposPersona] = useState<TipoPersonaAdmin[]>([]);

  const [tipoPersonaModalOpen, setTipoPersonaModalOpen] = useState(false);

  const [confirmarDesactivar, setConfirmarDesactivar] = useState<TerceroAdmin | null>(null);


  const cargarTiposPersona = useCallback(async (): Promise<void> => {
    try {
      const tipos = await tipoPersonaService.listarActivos();
      setTiposPersona(tipos);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No se pudieron cargar los tipos de persona.'); }
  }, []);


  const cargar = useCallback(async (): Promise<void> => {
    setLoading(true);
    try {
      const response = await terceroService.listarAdmin({ q: q.trim(), estado, tipoPersona: tipoPersonaFiltro || undefined, limit: 100 });
      setRows(response.data || []);
      setTotal(response.total || 0);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No se pudieron cargar los terceros.'); }
    finally { setLoading(false); }
  }, [q, estado, tipoPersonaFiltro]);


  useEffect(() => {
    if (!open) return;
    void cargarTiposPersona();
    void getCarritoCatalogosFacturacion()
      .then((response) => setCatalogos(response.data as Catalogos))
      .catch(() => toast.error('No se pudieron cargar los catálogos de facturación.'));
  }, [open, cargarTiposPersona]);


  useEffect(() => {
    if (!open) return;
    void cargar();
    // Recarga automáticamente al cambiar estado/tipoPersona (no al escribir en el buscador: eso solo aplica con Enter/Buscar).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, estado, tipoPersonaFiltro]);


  const seleccionarTipoPersona = (tipo: TipoPersonaSeleccionado): void => {
    const codigo = tipo.codigo as Draft['tipoPersona'];
    const disponibles = catalogos.tiposDocumento.filter((item) => codigo === 'JURIDICA' ? esEmpresa(item) : !esEmpresa(item));
    setDraft((prev) => ({ ...prev, tipoPersona: codigo, tipoDocumento: disponibles[0]?.codigo || '', nombreCompleto: '', razonSocial: '' }));
    void cargarTiposPersona();
  };


  const tiposDisponibles = useMemo(() => {
    const filtrados = catalogos.tiposDocumento.filter((tipo) => draft.tipoPersona === 'JURIDICA' ? esEmpresa(tipo) : !esEmpresa(tipo));
    return filtrados.length ? filtrados : catalogos.tiposDocumento;
  }, [catalogos.tiposDocumento, draft.tipoPersona]);

  const ciudades = useMemo(() => catalogos.departamentos.find((item) => item.departamentoId === draft.departamentoId)?.ciudades || [], [catalogos.departamentos, draft.departamentoId]);


  const abrirCrear = (): void => {
    const naturales = catalogos.tiposDocumento.filter((tipo) => !esEmpresa(tipo));
    setEditando(null);
    setDraft({ ...vacio, tipoDocumento: naturales[0]?.codigo || '' });
    setEditorOpen(true);
  };

  const abrirEditar = (item: TerceroAdmin): void => {
    setEditando(item);
    setDraft({
      tipoPersona: item.tipoPersona, tipoDocumento: item.tipoDocumento, numeroDocumento: item.numeroDocumento,
      nombreCompleto: item.nombreCompleto || '', razonSocial: item.razonSocial || '', dv: item.dv || '', email: item.email,
      telefono: item.telefono, direccion: item.direccion, ciudad: item.ciudad, departamento: item.departamento,
      ciudadId: item.ciudadId, departamentoId: item.departamentoId, pais: item.pais || 'CO',
    });
    setEditorOpen(true);
  };

  const guardar = async (): Promise<void> => {
    if (!draft.tipoDocumento || !draft.numeroDocumento || !draft.email || !draft.telefono || !draft.direccion || !draft.departamentoId || !draft.ciudadId) {
      toast.error('Completa todos los campos obligatorios.'); return;
    }
    if (draft.tipoPersona === 'NATURAL' ? !draft.nombreCompleto : !draft.razonSocial) {
      toast.error('Completa el nombre o razón social.'); return;
    }
    setSaving(true);
    try {
      if (editando) await terceroService.actualizarAdmin(idTercero(editando), draft);
      else await terceroService.crearAdmin(draft);
      toast.success(editando ? 'Tercero actualizado.' : 'Tercero creado.');
      setEditorOpen(false);
      await cargar();
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No se pudo guardar el tercero.'); }
    finally { setSaving(false); }
  };

  const cambiarEstado = async (item: TerceroAdmin): Promise<void> => {
    try {
      await terceroService.cambiarEstadoAdmin(idTercero(item), !item.estado);
      toast.success(item.estado ? 'Tercero desactivado.' : 'Tercero reactivado.');
      await cargar();
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No se pudo cambiar el estado.'); }
  };

  return {
    bloqueo,
    cargar,
    seleccionarTipoPersona,
    tiposDisponibles,
    ciudades,
    abrirCrear,
    abrirEditar,
    guardar,
    cambiarEstado,
    rows,
    total,
    q,
    setQ,
    estado,
    setEstado,
    tipoPersonaFiltro,
    setTipoPersonaFiltro,
    loading,
    saving,
    editorOpen,
    setEditorOpen,
    editando,
    draft,
    setDraft,
    catalogos,
    tiposPersona,
    tipoPersonaModalOpen,
    setTipoPersonaModalOpen,
    confirmarDesactivar,
    setConfirmarDesactivar,
  };
}
