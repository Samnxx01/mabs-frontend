import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { adminEntityId } from '@/app/utils/adminEntityId';
import { crearCoordinadorNiveles } from './coordinadorCargaNiveles';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { toast } from 'react-toastify';
import { useNivelesReferidoRealtime } from '@/app/realtime/useNivelesReferidoRealtime';
import { useEstadoSocket } from '@/app/realtime/useEstadoSocket';
import { getReferidoListarComisiones, postReferidoComisiones, postReferidoComisionesPersonalizar, postReferidoComisionesImportar, putReferidoComisiones, deleteReferidoComisiones } from '@/app/services/admin/parametrizacionGenyProcentService';
import { NivelGeneracion, normalizeNivelGeneracion, EditarForm, INITIAL_EDITAR, AlcanceMultinivel, FORMATO_ARCHIVO, FilaImportada, OrigenNiveles, Props } from './parametrizacionGenyProcentTipos';

/**
 * Estado, efectos y acciones de ParametrizacionGenyProcent. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useParametrizacionGenyProcent(props: Props) {
  const { scope = 'SUPER_ADMIN', alcance = 'VER', tenantSuperAdminId = null, tenantGlobalId = null, tenantLabel = null } = props;

  const [alcanceDialogOpen, setAlcanceDialogOpen] = useState(false);

  const inputImportRef = useRef<HTMLInputElement>(null);

  const [pagina, setPagina] = useState(1);

  const [filasPorPagina, setFilasPorPagina] = useState(5);

  const estadoSocket = useEstadoSocket();

  const [ultimaActualizacion, setUltimaActualizacion] = useState<Date | null>(null);

  const [ultimoAvisoRecibido, setUltimoAvisoRecibido] = useState<Date | null>(null);

  const [importPendiente, setImportPendiente] = useState<{ archivo: string; filas: FilaImportada[] } | null>(null);

  const [importando, setImportando] = useState(false);

  const [importTerminado, setImportTerminado] = useState<{ creados: number; actualizados: number; destino: string } | null>(null);

  // SuperAdmin de quien carga el archivo (lo informa el backend): destino por defecto al importar sin tenant elegido.
  const [saActorId, setSaActorId] = useState<string | null>(null);

  const [destinoImport, setDestinoImport] = useState<'MI_SA' | 'GLOBAL'>('MI_SA');

  const [origen, setOrigen] = useState<OrigenNiveles>('GLOBAL');

  const [propios, setPropios] = useState(true);

  // Tope de generaciones: lo define la política NIVELES_GENERACION del rol del usuario (null = sin tope).
  const [maxGeneracion, setMaxGeneracion] = useState<number | null>(null);

  const [politicaNiveles, setPoliticaNiveles] = useState<string | null>(null);

  // «Crear GenN» pide siempre el porcentaje: no hay valores por defecto.
  const [crearAbierto, setCrearAbierto] = useState(false);

  const [pctCrear, setPctCrear] = useState('');

  const [puedeAgregarGeneracion, setPuedeAgregarGeneracion] = useState(false);

  const [esDiosRaiz, setEsDiosRaiz] = useState(false);

  const [personalizando, setPersonalizando] = useState(false);

  const conAlcanceTenant = Boolean(tenantSuperAdminId || tenantGlobalId);

  const alcanceBody = {
    ...(tenantSuperAdminId ? { tenantSuperAdminId } : {}),
    ...(tenantGlobalId ? { tenantGlobalId } : {}),
  };

  const alcanceEfectivo: AlcanceMultinivel = scope === 'SUPER_ADMIN' ? 'TOTAL' : alcance;

  // Los niveles heredados (de otro alcance) no se editan en sitio: primero se personalizan.
  const heredadosDeOtroAlcance = !propios && (conAlcanceTenant || scope === 'TENANT_GLOBAL');

  const puedeEditar = alcanceEfectivo !== 'VER' && !heredadosDeOtroAlcance;

  const puedeCrearEliminar = alcanceEfectivo === 'TOTAL' && !heredadosDeOtroAlcance;

  const puedePersonalizar = alcanceEfectivo !== 'VER' && heredadosDeOtroAlcance;

  // Importar es la excepción: solo DIOS raíz (el backend lo valida de nuevo) y con alcance para crear niveles.
  const puedeImportar = esDiosRaiz && puedeCrearEliminar;

  const [niveles, setNiveles] = useState<NivelGeneracion[]>([]);

  const [loading, setLoading] = useState(false);

  const [creando, setCreando] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);


  // Edit modal
  const [modalAbierto, setModalAbierto] = useState(false);

  const [editandoId, setEditandoId] = useState<string | null>(null);

  const [formEditar, setFormEditar] = useState<EditarForm>(INITIAL_EDITAR);

  const [loadingEditar, setLoadingEditar] = useState(false);


  // Delete
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);


  // ── Helpers ────────────────────────────────────────────────────────────────

  const mostrarError = (texto: string) => {
    toast.error(texto);
    setErrorMsg(texto);
    setTimeout(() => setErrorMsg(null), 5000);
  };


  // ── Data ──────────────────────────────────────────────────────────────────

  /** Lee los niveles; quien la invoque decide si marca `loading` antes. */
  const coordinador = useMemo(() => crearCoordinadorNiveles((vigente): Promise<void> => {
    const qs = new URLSearchParams();
    if (tenantSuperAdminId) qs.set('tenantSuperAdminId', tenantSuperAdminId);
    if (tenantGlobalId) qs.set('tenantGlobalId', tenantGlobalId);
    return getReferidoListarComisiones(qs)
      .then((res) => {
        if (!vigente()) return;
        const lista: NivelGeneracion[] = Array.isArray(res?.data)
          ? res.data.map(normalizeNivelGeneracion)
          : [];
        setNiveles(lista.sort((a, b) => a.GeneracionLevel - b.GeneracionLevel));
        setOrigen((res?.alcance as OrigenNiveles) ?? 'GLOBAL');
        setPropios(res?.propios !== false);
        setEsDiosRaiz(res?.capacidades?.esDiosRaiz === true);
        setPuedeAgregarGeneracion(res?.capacidades?.puedeAgregarGeneracion === true);
        setSaActorId(res?.capacidades?.tenantSuperAdminId ?? null);
        const tope = res?.capacidades?.maxGeneracion;
        setMaxGeneracion(tope === null || tope === undefined ? null : Number(tope));
        setPoliticaNiveles(res?.capacidades?.politicaNiveles ?? null);
      })
      .catch((err: unknown) => {
        if (!vigente()) return;
        mostrarError((err as Error).message || 'Error al cargar niveles.');
      })
      .finally(() => {
        if (!vigente()) return;
        setLoading(false);
        setUltimaActualizacion(new Date());
      });
  }), [tenantSuperAdminId, tenantGlobalId, scope]);

  /** Recarga marcando `loading` (socket, intervalo y acciones del usuario). */
  const cargarNiveles = useCallback(async () => {
    setLoading(true);
    await coordinador.cargar();
  }, [coordinador]);

  // Carga inicial y al cambiar el alcance: marca `loading` durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([coordinador], () => {
    // La selección, las capacidades y la importación pertenecen únicamente a la rama anterior.
    setLoading(true);
    setNiveles([]);
    setPagina(1);
    setErrorMsg(null);
    setCrearAbierto(false);
    setModalAbierto(false);
    setEditandoId(null);
    setImportPendiente(null);
    setImportTerminado(null);
    setDestinoImport('MI_SA');
    setSaActorId(null);
    setEsDiosRaiz(false);
    setPuedeAgregarGeneracion(false);
    setMaxGeneracion(null);
    setPoliticaNiveles(null);
    setPropios(false);
    setOrigen('GLOBAL');
    setUltimoAvisoRecibido(null);
    setUltimaActualizacion(null);
  }, { incluirMontaje: true });
  useEffect(() => {
    const detener = coordinador.activar();
    void coordinador.cargar();
    return detener;
  }, [coordinador]);


  // Tiempo real: otro usuario creó/editó/eliminó niveles (o los personalizó) → se vuelve a consultar con mi JWT.
  useNivelesReferidoRealtime(() => {
    setUltimoAvisoRecibido(new Date());
    return cargarNiveles();
  }, ['niveles']);


  // Respaldo: un cambio hecho directo en la base de datos o con el socket caído no emite aviso en tiempo real.
  // Se vuelve a consultar al recuperar la conexión, al volver a la pestaña y, sin socket, cada 20 s con la pestaña visible.
  const estadoPrevioRef = useRef(estadoSocket);

  useEffect(() => {
    if (estadoPrevioRef.current !== 'connected' && estadoSocket === 'connected') void cargarNiveles();
    estadoPrevioRef.current = estadoSocket;
  }, [estadoSocket, cargarNiveles]);

  useEffect(() => {
    const alVolver = (): void => { if (document.visibilityState === 'visible') void cargarNiveles(); };
    document.addEventListener('visibilitychange', alVolver);
    const intervalo = estadoSocket === 'connected'
      ? undefined
      : setInterval(() => { if (document.visibilityState === 'visible') void cargarNiveles(); }, 20_000);
    return () => {
      document.removeEventListener('visibilitychange', alVolver);
      if (intervalo) clearInterval(intervalo);
    };
  }, [estadoSocket, cargarNiveles]);


  // ── CRUD ──────────────────────────────────────────────────────────────────

  const abrirCrear = () => {
    // Gen0 (raíz) siempre es 0 %: no pide porcentaje. Las demás generaciones lo exigen.
    if (niveles.length === 0) { void handleCrear(); return; }
    setPctCrear('');
    setCrearAbierto(true);
  };


  const handleCrear = async () => {
    const esRaiz = niveles.length === 0;
    const pct = pctCrear.trim() === '' ? NaN : Number(pctCrear.replace(',', '.'));
    if (!esRaiz && (!Number.isFinite(pct) || pct < 0 || pct > 100)) {
      toast.error('Indica el porcentaje de la generación (entre 0 y 100).');
      return;
    }
    setCreando(true);
    try {
      await postReferidoComisiones(niveles, esRaiz, pct, alcanceBody);
      toast.success(`Nivel Gen${niveles.length} creado correctamente.`);
      setCrearAbierto(false);
      await cargarNiveles();
    } catch (err: unknown) {
      mostrarError((err as Error).message || 'Error al crear nivel.');
    } finally {
      setCreando(false);
    }
  };


  // Copia los niveles heredados al tenant elegido para poder editarlos sin afectar a los demás.
  const handlePersonalizar = async () => {
    setPersonalizando(true);
    try {
      await postReferidoComisionesPersonalizar(alcanceBody);
      toast.success('Niveles propios creados. Ya puedes editarlos.');
      await cargarNiveles();
    } catch (err: unknown) {
      mostrarError((err as Error).message || 'Error al personalizar niveles.');
    } finally {
      setPersonalizando(false);
    }
  };


  // ── Exportar / importar ───────────────────────────────────────────────────

  const handleExportar = () => {
    const payload = {
      formato: FORMATO_ARCHIVO,
      version: 1,
      exportadoEn: new Date().toISOString(),
      alcance: { tipo: origen, tenant: tenantLabel ?? 'Global' },
      niveles: niveles.map((n) => ({
        GeneracionLevel: n.GeneracionLevel,
        NombreLevel: n.NombreLevel,
        porcentaje: n.porcentaje, // decimal: 0.25 = 25%
      })),
    };
    const nombre = (tenantLabel ?? 'global').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'global';
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `niveles-multinivel-${nombre}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Niveles exportados.');
  };


  const handleArchivoSeleccionado = async (evento: React.ChangeEvent<HTMLInputElement>) => {
    const archivo = evento.target.files?.[0];
    evento.target.value = ''; // permite volver a elegir el mismo archivo
    if (!archivo) return;
    try {
      const json = JSON.parse(await archivo.text());
      const lista: unknown = Array.isArray(json) ? json : json?.niveles;
      if (!Array.isArray(lista) || lista.length === 0) throw new Error('El archivo no contiene niveles.');
      const filas: FilaImportada[] = lista.map((fila, i: number) => {
        const gen = Number(fila?.GeneracionLevel);
        const pct = Number(fila?.porcentaje);
        if (!Number.isInteger(gen) || gen < 0) throw new Error(`Fila ${i + 1}: GeneracionLevel inválido.`);
        if (!Number.isFinite(pct) || pct < 0 || pct > 1) throw new Error(`Fila ${i + 1}: porcentaje debe estar entre 0 y 1 (0.25 = 25%).`);
        return { GeneracionLevel: gen, NombreLevel: String(fila?.NombreLevel ?? `Gen${gen}`), porcentaje: pct };
      });
      setImportPendiente({ archivo: archivo.name, filas });
    } catch (err: unknown) {
      mostrarError((err as Error)?.message ? `Archivo inválido: ${(err as Error).message}` : 'Archivo inválido: no es un JSON de niveles.');
    }
  };


  const confirmarImportacion = async () => {
    if (!importPendiente) return;
    setImportando(true);
    try {
      // Con un tenant elegido va a ese tenant; sin ninguno, a mi TenantSuperAdmin (o a los globales si se pide).
      const destinoBody = conAlcanceTenant
        ? alcanceBody
        : destinoImport === 'GLOBAL' || !saActorId
          ? { destino: 'GLOBAL' }
          : { tenantSuperAdminId: saActorId };
      const res = await postReferidoComisionesImportar(importPendiente, destinoBody);
      setImportPendiente(null);
      setImportTerminado({
        creados: Number(res?.creados ?? 0),
        actualizados: Number(res?.actualizados ?? 0),
        destino: etiquetaDestinoImport,
      });
      await cargarNiveles();
    } catch (err: unknown) {
      mostrarError((err as Error).message || 'Error al importar niveles.');
      setImportPendiente(null);
    } finally {
      setImportando(false);
    }
  };


  const abrirEditar = (n: NivelGeneracion) => {
    setEditandoId(adminEntityId(n));
    const pctVal = n.porcentaje * 100;
    setFormEditar({
      NombreLevel: n.NombreLevel,
      porcentaje: `${pctVal % 1 === 0 ? pctVal : pctVal.toFixed(2)}`,
    });
    setModalAbierto(true);
  };


  const handleGuardarEdicion = async () => {
    if (!editandoId) return;
    if (!formEditar.NombreLevel.trim()) {
      mostrarError('El nombre del nivel es obligatorio.');
      return;
    }
    const pct = formEditar.porcentaje.trim() === '' ? NaN : Number(formEditar.porcentaje.replace(',', '.'));
    if (isNaN(pct) || pct < 0 || pct > 100) {
      mostrarError('El porcentaje debe estar entre 0 y 100.');
      return;
    }
    setLoadingEditar(true);
    try {
      await putReferidoComisiones(editandoId, formEditar, pct);
      toast.success('Nivel actualizado correctamente.');
      setModalAbierto(false);
      await cargarNiveles();
    } catch (err: unknown) {
      mostrarError((err as Error).message || 'Error al actualizar nivel.');
    } finally {
      setLoadingEditar(false);
    }
  };


  const handleEliminar = async (id: string, nombre: string) => {
    if (!window.confirm(`¿Eliminar el nivel ${nombre}? Esta acción no se puede deshacer.`)) return;
    setEliminandoId(id);
    try {
      await deleteReferidoComisiones(id);
      toast.success(`Nivel ${nombre} eliminado.`);
      await cargarNiveles();
    } catch (err: unknown) {
      mostrarError((err as Error).message || 'Error al eliminar nivel.');
    } finally {
      setEliminandoId(null);
    }
  };


  // ── Derived ───────────────────────────────────────────────────────────────

  const ultimoGen = niveles.length > 0
    ? Math.max(...niveles.map(n => n.GeneracionLevel))
    : -1;

  // El backend rechaza niveles por encima del tope de su rol (Gen4; sin tope para DIOS raíz).
  const maxAlcanzado = maxGeneracion !== null && ultimoGen >= maxGeneracion;

  const siguienteGen = ultimoGen + 1;

  const nivelesConComision = niveles.filter(n => n.GeneracionLevel > 0);


  const etiquetaDestinoImport = conAlcanceTenant
    ? (tenantLabel ?? 'el tenant seleccionado')
    : destinoImport === 'GLOBAL' || !saActorId
      ? 'los niveles globales'
      : 'tu TenantSuperAdmin';


  // ── Tabla de datos ────────────────────────────────────────────────────────

  const totalPaginas = Math.max(1, Math.ceil(niveles.length / filasPorPagina));

  const paginaActual = Math.min(pagina, totalPaginas);

  const filasPagina = niveles
    .slice((paginaActual - 1) * filasPorPagina, paginaActual * filasPorPagina)
    .map((n) => ({ ...n, id: n.iud }));

  return {
    inputImportRef,
    estadoSocket,
    conAlcanceTenant,
    puedeEditar,
    puedeCrearEliminar,
    puedePersonalizar,
    puedeImportar,
    cargarNiveles,
    abrirCrear,
    handleCrear,
    handlePersonalizar,
    handleExportar,
    handleArchivoSeleccionado,
    confirmarImportacion,
    abrirEditar,
    handleGuardarEdicion,
    handleEliminar,
    maxAlcanzado,
    siguienteGen,
    nivelesConComision,
    etiquetaDestinoImport,
    paginaActual,
    filasPagina,
    alcanceDialogOpen,
    setAlcanceDialogOpen,
    setPagina,
    filasPorPagina,
    setFilasPorPagina,
    ultimaActualizacion,
    ultimoAvisoRecibido,
    importPendiente,
    setImportPendiente,
    importando,
    importTerminado,
    setImportTerminado,
    saActorId,
    destinoImport,
    setDestinoImport,
    origen,
    propios,
    maxGeneracion,
    politicaNiveles,
    crearAbierto,
    setCrearAbierto,
    pctCrear,
    setPctCrear,
    puedeAgregarGeneracion,
    esDiosRaiz,
    personalizando,
    niveles,
    loading,
    creando,
    errorMsg,
    modalAbierto,
    setModalAbierto,
    formEditar,
    setFormEditar,
    loadingEditar,
    eliminandoId,
  };
}
