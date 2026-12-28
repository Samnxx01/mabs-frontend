import { useListadoPaginado } from '@/app/hooks/useListadoPaginado';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import terceroService, { type TerceroAdmin } from '@/app/services/terceroService';
import tipoPersonaService, { type TipoPersonaAdmin } from '@/app/services/tipoPersonaService';
import { type TipoPersonaSeleccionado } from '../TipoPersonaCrudSubModal';
import { useBloqueoFormulario } from '@/app/hooks/useBloqueoFormulario';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { conservarIgual } from '@/app/utils/conservarIgual';
import { getCarritoCatalogosFacturacion } from '@/app/services/admin/tercerosCrudModalService';
import { Catalogos, Draft, vacio, idTercero, esEmpresa, Props } from './tercerosCrudModalTipos';
import { codigoCatalogoDesdeDian } from '@/app/utils/facturacion/adquirenteDian';

/**
 * Estado, efectos y acciones de TercerosCrudModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useTercerosCrudModal(props: Props) {
  const { open } = props;
  /** Solo el formulario de alta, abierto desde el inicio con los datos recibidos (facturación). */
  const soloEditor = props.renderMode === 'editor';
  const prefillTipoDocumento = soloEditor ? props.prefill?.tipoDocumento ?? '' : '';



  const [q, setQ] = useState('');

  const [estado, setEstado] = useState('true');

  const [tipoPersonaFiltro, setTipoPersonaFiltro] = useState('');


  const [saving, setSaving] = useState(false);

  const [editorOpen, setEditorOpen] = useState(soloEditor);

  const [editando, setEditando] = useState<TerceroAdmin | null>(null);

  // Mientras se edita un registro existente, queda bloqueado para el resto de usuarios.
  const bloqueo = useBloqueoFormulario('TERCERO', editando ? idTercero(editando) : '', editorOpen && Boolean(editando));

  const [draft, setDraft] = useState<Draft>(() => (soloEditor ? { ...vacio, ...props.prefill } : vacio));

  const [catalogos, setCatalogos] = useState<Catalogos>({ tiposDocumento: [], departamentos: [] });

  const [tiposPersona, setTiposPersona] = useState<TipoPersonaAdmin[]>([]);

  const [tipoPersonaModalOpen, setTipoPersonaModalOpen] = useState(false);

  const [confirmarDesactivar, setConfirmarDesactivar] = useState<TerceroAdmin | null>(null);


  const cargarTiposPersona = useCallback((): Promise<void> => tipoPersonaService.listarActivos()
    .then((tipos) => { setTiposPersona(tipos); })
    .catch((error) => { toast.error(error instanceof Error ? error.message : 'No se pudieron cargar los tipos de persona.'); }), []);


  // Listado paginado en el servidor. La búsqueda se aplica con Enter o el botón (como antes); cambiar estado o tipo la aplica
  // sola. Un filtro nuevo vuelve a la página 1; recargar (guardar, desactivar) conserva la página.
  const [qAplicada, setQAplicada] = useState('');

  const listado = useListadoPaginado<TerceroAdmin>(
    async (page, limit) => {
      const response = await terceroService.listarAdminPaginado({ q: qAplicada, estado, tipoPersona: tipoPersonaFiltro || undefined, page, limit });
      return { data: response.data || [], total: response.total || 0 };
    },
    {
      clave: `${qAplicada}|${estado}|${tipoPersonaFiltro}`,
      tamano: 25,
      activo: open && !soloEditor,
      alFallar: (error) => toast.error(error instanceof Error ? error.message : 'No se pudieron cargar los terceros.'),
    },
  );

  // Solo se invalida la lista; cada recarga vuelve a autorizarse con la sesion activa.
  useParametrizacionRealtime(['terceros'], () => listado.recargar(), open && !saving);

  const rows = listado.filas;

  const total = listado.total;

  const loading = listado.cargando;

  const recargarListado = listado.recargar;

  const cargar = useCallback(async (): Promise<void> => {
    setQAplicada(q.trim());
    recargarListado();
  }, [q, recargarListado]);


  useEffect(() => {
    if (!open) return;
    void cargarTiposPersona();
    void getCarritoCatalogosFacturacion()
      .then((response) => {
        const datos = response.data as Catalogos;
        setCatalogos(datos);
        // El alta desde facturación llega con el código DIAN del documento: se traduce al código del catálogo.
        if (prefillTipoDocumento) setDraft((prev) => ({ ...prev, tipoDocumento: codigoCatalogoDesdeDian(datos.tiposDocumento, prefillTipoDocumento) }));
      })
      .catch(() => toast.error('No se pudieron cargar los catálogos de facturación.'));
  }, [open, cargarTiposPersona, prefillTipoDocumento]);

  // Catálogos cambiados con el diálogo abierto: se releen en silencio sin tocar el borrador.
  const recargarCatalogos = (): void => {
    if (!open) return;
    void getCarritoCatalogosFacturacion()
      .then((response) => setCatalogos((previo) => conservarIgual(previo, response.data as Catalogos)))
      .catch(() => undefined);
  };
  useEventoRealtime('catalogosPerfil', recargarCatalogos);
  useContenidoPublicoEnVivo('ubicacion-colombia', recargarCatalogos);
  useContenidoPublicoEnVivo('tipos-persona', () => { if (open) void cargarTiposPersona(); });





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
      else {
        const creado = await terceroService.crearAdmin(draft);
        if (soloEditor) {
          toast.success('Tercero creado.');
          props.onGuardado?.(creado);
          props.onOpenChange(false);
          return;
        }
      }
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

  /** Cierra el editor; en modo solo editor cierra todo el diálogo. */
  const cerrarEditor = (): void => {
    if (soloEditor) props.onOpenChange(false);
    else setEditorOpen(false);
  };

  return {
    soloEditor,
    cerrarEditor,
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
    paginacion: listado.controles,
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
