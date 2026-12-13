import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import tipoPersonaService, { type TipoPersonaAdmin } from '@/app/services/tipoPersonaService';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { Draft, vacio, idTipoPersona, aSeleccion, Props } from './tipoPersonaCrudSubModalTipos';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de TipoPersonaCrudSubModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useTipoPersonaCrudSubModal(props: Props) {
  const { open, onOpenChange, onSelect } = props;

  const [rows, setRows] = useState<TipoPersonaAdmin[]>([]);

  const [total, setTotal] = useState(0);

  const [q, setQ] = useState('');

  const [estado, setEstado] = useState('true');

  const [loading, setLoading] = useState(false);

  const [saving, setSaving] = useState(false);

  const [editorOpen, setEditorOpen] = useState(false);

  const [editando, setEditando] = useState<TipoPersonaAdmin | null>(null);

  // Mientras se edita un registro existente, queda bloqueado para el resto de usuarios.
  const bloqueo = useBloqueoFormulario('TIPO_PERSONA', editando ? idTipoPersona(editando) : '', editorOpen && Boolean(editando));

  const [draft, setDraft] = useState<Draft>(vacio);


  /** Lee la lista con los filtros vigentes; quien la invoque decide si marca `loading` antes. */
  const leer = useCallback((): Promise<void> => tipoPersonaService.listarAdmin({ q: q.trim(), estado, limit: 100 })
    .then((response) => {
      setRows(response.data || []);
      setTotal(response.total || 0);
    })
    .catch((error) => {
      toast.error(error instanceof Error ? error.message : 'No se pudieron cargar los tipos de persona.');
    })
    .finally(() => { setLoading(false); }), [q, estado]);

  /** Recarga marcando `loading` (acciones). */
  const cargar = useCallback((): Promise<void> => {
    setLoading(true);
    return leer();
  }, [leer]);


  // Al abrir o cambiar de filtro: marca la carga durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, leer], () => { if (open) setLoading(true); }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    void leer();
  }, [open, leer]);


  const abrirCrear = (): void => {
    setEditando(null);
    setDraft(vacio);
    setEditorOpen(true);
  };


  const abrirEditar = (item: TipoPersonaAdmin): void => {
    setEditando(item);
    setDraft({ codigo: item.codigo, nombre: item.nombre, descripcion: item.descripcion || '', codigoDian: item.codigoDian || '' });
    setEditorOpen(true);
  };


  const guardar = async (): Promise<void> => {
    if (!draft.codigo.trim() || !draft.nombre.trim()) {
      toast.error('Completa código y nombre.');
      return;
    }
    setSaving(true);
    try {
      let resultado: TipoPersonaAdmin;
      if (editando) {
        resultado = await tipoPersonaService.actualizar(idTipoPersona(editando), draft);
        toast.success('Tipo de persona actualizado.');
      } else {
        resultado = await tipoPersonaService.crear(draft);
        toast.success('Tipo de persona creado.');
      }
      setEditorOpen(false);
      await cargar();
      if (!editando && onSelect) {
        onSelect(aSeleccion(resultado));
        onOpenChange(false);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo guardar el tipo de persona.');
    } finally {
      setSaving(false);
    }
  };


  const cambiarEstado = async (item: TipoPersonaAdmin): Promise<void> => {
    try {
      await tipoPersonaService.cambiarEstado(idTipoPersona(item), !item.estado);
      toast.success(item.estado ? 'Tipo de persona desactivado.' : 'Tipo de persona reactivado.');
      await cargar();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo cambiar el estado.');
    }
  };


  const usar = (item: TipoPersonaAdmin): void => {
    if (!onSelect) return;
    onSelect(aSeleccion(item));
    onOpenChange(false);
  };

  return {
    bloqueo,
    cargar,
    abrirCrear,
    abrirEditar,
    guardar,
    cambiarEstado,
    usar,
    rows,
    total,
    q,
    setQ,
    estado,
    setEstado,
    loading,
    saving,
    editorOpen,
    setEditorOpen,
    editando,
    draft,
    setDraft,
  };
}
