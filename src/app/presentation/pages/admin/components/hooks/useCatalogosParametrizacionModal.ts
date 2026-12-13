import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import catalogoValorService, { type CatalogoValor } from '@/app/services/catalogoValorService';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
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


  const cargarGrupos = useCallback((): Promise<void> => catalogoValorService.listarGrupos()
    .then((lista) => {
      setGrupos(lista);
      setGrupo((actual) => actual || lista[0] || '');
    })
    .catch((e) => {
      toast.error(errMsg(e, 'No se pudieron cargar los catálogos.'));
    }), []);


  /** Lee los valores de un grupo; quien la invoque decide si marca `loading` antes. */
  const leerValores = useCallback((g: string): Promise<void> => {
    if (!g) return Promise.resolve();
    return catalogoValorService.listarAdmin(g)
      .then((lista) => { setValores(lista); })
      .catch((e) => {
        toast.error(errMsg(e, 'No se pudieron cargar los valores.'));
      })
      .finally(() => { setLoading(false); });
  }, []);


  /** Recarga marcando `loading` (acciones y tiempo real); sin grupo vacía la lista. */
  const cargarValores = useCallback((g: string): Promise<void> => {
    if (!g) setValores([]);
    else setLoading(true);
    return leerValores(g);
  }, [leerValores]);


  useEffect(() => { if (open) void cargarGrupos(); }, [open, cargarGrupos]);

  // Al abrir o cambiar de grupo: marca la carga (o vacía la lista sin grupo) durante el render.
  useAjustarAlCambiar([open, grupo], () => {
    if (!open) return;
    if (grupo) setLoading(true);
    else setValores([]);
  }, { incluirMontaje: true });
  useEffect(() => { if (open) void leerValores(grupo); }, [open, grupo, leerValores]);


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
