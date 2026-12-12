import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import catalogoValorService, { type CatalogoValor } from '@/app/services/catalogoValorService';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { Draft, DRAFT_VACIO, errMsg, idDe, Props } from './catalogosParametrizacionModalTipos';

/**
 * Estado, efectos y acciones de CatalogosParametrizacionModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useCatalogosParametrizacionModal(props: Props) {
  const { open } = props;

  const [grupos, setGrupos] = useState<string[]>([]);

  const [grupo, setGrupo] = useState('');

  const [valores, setValores] = useState<CatalogoValor[]>([]);

  const [loading, setLoading] = useState(false);

  const [guardando, setGuardando] = useState(false);

  const [editando, setEditando] = useState<CatalogoValor | null>(null);

  const [formAbierto, setFormAbierto] = useState(false);

  // Mientras se edita un valor existente, queda bloqueado para el resto de usuarios.
  const bloqueo = useBloqueoFormulario('CATALOGO_VALOR', editando ? idDe(editando) : '', formAbierto && Boolean(editando));

  const [draft, setDraft] = useState<Draft>(DRAFT_VACIO);

  const [nuevoGrupo, setNuevoGrupo] = useState('');


  const cargarGrupos = useCallback(async () => {
    try {
      const lista = await catalogoValorService.listarGrupos();
      setGrupos(lista);
      setGrupo((actual) => actual || lista[0] || '');
    } catch (e) {
      toast.error(errMsg(e, 'No se pudieron cargar los catálogos.'));
    }
  }, []);


  const cargarValores = useCallback(async (g: string) => {
    if (!g) { setValores([]); return; }
    try {
      setLoading(true);
      setValores(await catalogoValorService.listarAdmin(g));
    } catch (e) {
      toast.error(errMsg(e, 'No se pudieron cargar los valores.'));
    } finally {
      setLoading(false);
    }
  }, []);


  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona: la función escribe el estado al resolver la petición y el análisis estático la trata como síncrona; no hay reinicio síncrono que mover al render
  useEffect(() => { if (open) void cargarGrupos(); }, [open, cargarGrupos]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
  useEffect(() => { if (open) void cargarValores(grupo); }, [open, grupo, cargarValores]);


  // Tiempo real: cualquier cambio de catálogos (de este u otro usuario) refresca la lista.
  useContenidoPublicoEnVivo('catalogos-valores', () => {
    if (!open) return;
    void cargarGrupos();
    void cargarValores(grupo);
  });


  const abrirForm = (valor: CatalogoValor | null): void => {
    setEditando(valor);
    setDraft(valor
      ? { codigo: valor.codigo, nombre: valor.nombre, descripcion: valor.descripcion ?? '', orden: String(valor.orden ?? 0) }
      : DRAFT_VACIO);
    setFormAbierto(true);
  };


  const guardar = async (): Promise<void> => {
    const grupoFinal = (editando ? grupo : (nuevoGrupo.trim() || grupo)).toUpperCase().replace(/\s+/g, '_');
    if (!grupoFinal) { toast.error('Seleccione o escriba un grupo.'); return; }
    if (!draft.nombre.trim()) { toast.error('El nombre es obligatorio.'); return; }
    if (!editando && !draft.codigo.trim()) { toast.error('El código es obligatorio.'); return; }
    try {
      setGuardando(true);
      if (editando) {
        await catalogoValorService.actualizar(idDe(editando), {
          nombre: draft.nombre.trim(),
          descripcion: draft.descripcion.trim(),
          orden: Number(draft.orden) || 0,
        });
        toast.success('Valor actualizado.');
      } else {
        await catalogoValorService.crear({
          grupo: grupoFinal,
          codigo: draft.codigo,
          nombre: draft.nombre.trim(),
          descripcion: draft.descripcion.trim(),
          orden: Number(draft.orden) || 0,
        });
        toast.success('Valor creado.');
        setNuevoGrupo('');
        setGrupo(grupoFinal);
      }
      setFormAbierto(false);
      await cargarGrupos();
      await cargarValores(grupoFinal);
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo guardar el valor.'));
    } finally {
      setGuardando(false);
    }
  };


  const alternarEstado = async (v: CatalogoValor): Promise<void> => {
    try {
      await catalogoValorService.actualizar(idDe(v), { estado: !v.estado });
      toast.success(v.estado ? 'Valor desactivado.' : 'Valor reactivado.');
      await cargarValores(grupo);
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo cambiar el estado.'));
    }
  };

  return {
    bloqueo,
    abrirForm,
    guardar,
    alternarEstado,
    grupos,
    grupo,
    setGrupo,
    valores,
    loading,
    guardando,
    editando,
    formAbierto,
    setFormAbierto,
    draft,
    setDraft,
    nuevoGrupo,
    setNuevoGrupo,
  };
}
