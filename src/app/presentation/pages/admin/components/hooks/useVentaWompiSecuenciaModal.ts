import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';
import { toast } from 'react-toastify';
import billingSecuencialService, { type TipoSecuenciaEmision } from '@/app/services/billingSecuencialService';
import facturacionSoporteDocumentoService, { type FacturacionSoporteDocumentoCatalogo } from '@/app/services/facturacionSoporteDocumentoService';
import { useInventarioRealtime } from '@/app/presentation/pages/admin/inventario/useInventarioRealtime';
import { useRealtimeConnectionStatus } from '@/app/realtime/useRealtimeConnectionStatus';
import { formatDocNumero } from '@/app/services/inventario/documentoSoporteNumeracion';
import type { DocumentoSoporteTipoConfig } from '@/app/types/inventario/documentoSoporte';

import { esCodigoClasificacionValido, type ClasificacionEmision } from '@/app/utils/tiposSecuenciaClasificacion';
import { CodigoReferenciaVenta, filtrarTiposSecuenciaVenta, etiquetaTipo, validarCodigoRespuestaApi, normalizarTipoLimite, normalizarTipoSecuencia, metaDesdeConfig, clampSequenceDigits, toContadorNoNegativo, capacidadMaximaSecuencia, derivarPrefijoDesdeCodigo, defaultConfig, NuevoTipoDraft, VALOR_NUEVO_TIPO_MODAL, blankNuevoTipoDraft, blankClasificacionDraft, mergeTiposModalOpciones, draftDesdeConfig, FilaResumenSecuencia, filaResumenDesdeTipo, resolverMaxRegistrosEfectivo, Props } from './ventaWompiSecuenciaModalTipos';

/**
 * Estado, efectos y acciones de VentaWompiSecuenciaModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useVentaWompiSecuenciaModal(props: Props) {
  const { open, onOpenChange, onSaved, tipoInicial, codigoRestringido } = props;

  const realtimeConnected = useRealtimeConnectionStatus();

  const [codigoSecuencia, setCodigoSecuencia] = useState<CodigoReferenciaVenta>('');

  const [loading, setLoading] = useState(false);

  const [saving, setSaving] = useState(false);

  const [reseteando, setReseteando] = useState(false);

  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const [resetTodosConfirmOpen, setResetTodosConfirmOpen] = useState(false);

  const [procesandoTodos, setProcesandoTodos] = useState(false);

  const [nuevoTipoOpen, setNuevoTipoOpen] = useState(false);

  const [creandoTipo, setCreandoTipo] = useState(false);

  const [nuevoTipoDraft, setNuevoTipoDraft] = useState<NuevoTipoDraft>(blankNuevoTipoDraft);

  const [tipoModalSeleccionado, setTipoModalSeleccionado] = useState(VALOR_NUEVO_TIPO_MODAL);

  const [catalogoDocumentos, setCatalogoDocumentos] = useState<FacturacionSoporteDocumentoCatalogo[]>([]);

  const [tiposEnriquecidos, setTiposEnriquecidos] = useState<DocumentoSoporteTipoConfig[]>([]);

  const [config, setConfig] = useState<DocumentoSoporteTipoConfig>(() => defaultConfig());

  const [clasificaciones, setClasificaciones] = useState<ClasificacionEmision[]>([]);

  const [cargandoClasificaciones, setCargandoClasificaciones] = useState(false);

  const [guardandoClasificacion, setGuardandoClasificacion] = useState(false);

  const [agregarClasificacionOpen, setAgregarClasificacionOpen] = useState(false);

  const [nuevaClasificacionDraft, setNuevaClasificacionDraft] = useState(blankClasificacionDraft);

  const opcionesClasificacion = useMemo(
    () => [...clasificaciones].sort((a, b) => a.id - b.id),
    [clasificaciones],
  );

  const tiposModalOpciones = useMemo(
    () => mergeTiposModalOpciones(tiposEnriquecidos, catalogoDocumentos),
    [tiposEnriquecidos, catalogoDocumentos],
  );

  const esNuevoTipoModal = tipoModalSeleccionado === VALOR_NUEVO_TIPO_MODAL;


  const metaTipo = useMemo(() => metaDesdeConfig(config), [config]);

  const sinTiposConfigurados = catalogoDocumentos.length === 0;

  /** Código del tipo de referencia seleccionado: única fuente para reset, recalcular y guardar. */
  const codigoSeleccionadoFormulario = String(codigoSecuencia || '').trim().toUpperCase();

  const sinTipoSeleccionado = !codigoSeleccionadoFormulario;

  const tipoLimite = normalizarTipoLimite(config.tipoLimiteRegistros);

  const conLimite = tipoLimite === 'CON_LIMITE';

  const esProductosContador = codigoSeleccionadoFormulario === 'SECUENCIA_PRODUCTOS'
    || String(config.tipoSecuencia || '').trim().toUpperCase() === 'PRODUCTOS_CONTADOR';

  const tipoCatalogoSeleccionado = useMemo(
    () => catalogoDocumentos.find((t) => t.codigo === codigoSeleccionadoFormulario) || null,
    [catalogoDocumentos, codigoSeleccionadoFormulario],
  );

  const tipoSeleccionado = useMemo(
    () => tiposEnriquecidos.find((t) => t.codigo === codigoSeleccionadoFormulario) || null,
    [tiposEnriquecidos, codigoSeleccionadoFormulario],
  );

  const etiquetaSeleccionada = etiquetaTipo(tipoSeleccionado || tipoCatalogoSeleccionado || config);

  const codigoActivo = codigoSeleccionadoFormulario;

  const prefijoTipo = String(tipoSeleccionado?.prefijo || config.prefijo || '').trim().toUpperCase();

  const filasResumen = useMemo((): FilaResumenSecuencia[] => {
    const map = new Map<string, FilaResumenSecuencia>();
    for (const row of tiposEnriquecidos) {
      const fila = filaResumenDesdeTipo(row);
      if (fila.codigo) map.set(fila.codigo, fila);
    }
    for (const row of catalogoDocumentos) {
      const codigo = String(row.codigo || '').trim().toUpperCase();
      if (!codigo || map.has(codigo)) continue;
      map.set(codigo, filaResumenDesdeTipo(defaultConfig({
        codigo,
        nombre: row.nombre ?? '',
        descripcion: row.descripcion ?? '',
        tipoSecuencia: row.tipoSecuencia ?? undefined,
      })));
    }
    return [...map.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }, [tiposEnriquecidos, catalogoDocumentos]);


  /** Última lista de clasificaciones, para que la normalización no cambie de identidad (y no relance `loadConfig`) al llegar las clasificaciones. */
  const opcionesClasificacionRef = useRef(opcionesClasificacion);
  useEffect(() => { opcionesClasificacionRef.current = opcionesClasificacion; }, [opcionesClasificacion]);

  const normalizarDesdeParametrizacion = useCallback((row: DocumentoSoporteTipoConfig): DocumentoSoporteTipoConfig => {
    const secuencia = Math.max(0, Number(row.secuencia) ?? Number(row.siguiente) ?? 0);
    const siguiente = Math.max(0, Number(row.siguiente) ?? secuencia);
    return {
      ...row,
      tipoSecuencia: normalizarTipoSecuencia(row.tipoSecuencia, opcionesClasificacionRef.current) as TipoSecuenciaEmision,
      tipoLimiteRegistros: normalizarTipoLimite(row.tipoLimiteRegistros),
      secuencia,
      siguiente,
    };
  }, []);


  const refrescarCatalogoDocumentos = useCallback((): Promise<FacturacionSoporteDocumentoCatalogo[]> => facturacionSoporteDocumentoService
    .listarCatalogo()
    .then((catalogo) => {
      const rows = codigoRestringido ? catalogo.filter(row => row.codigo === codigoRestringido) : catalogo;
      setCatalogoDocumentos(rows);
      return rows;
    }), [codigoRestringido]);


  const refrescarTiposEnriquecidos = useCallback((): Promise<DocumentoSoporteTipoConfig[]> => billingSecuencialService
    .listarTiposConfig()
    .then((rows) => {
      const ventaTipos = filtrarTiposSecuenciaVenta(rows).filter(row => !codigoRestringido || row.codigo === codigoRestringido);
      setTiposEnriquecidos(ventaTipos);
      return ventaTipos;
    }), [codigoRestringido]);


  const exportarParametrizacion = useCallback((): void => {
    const registros = filtrarTiposSecuenciaVenta(tiposEnriquecidos).map((row) => ({
      registroKind: 'TIPO_CONFIG',
      facturacionSoporteDocumentoId: row.facturacionSoporteDocumentoId || null,
      billingSecuencialId: row.billingSecuencialId || null,
      codigoConfig: String(row.codigo || '').trim().toUpperCase(),
      nombreTipo: row.nombre || null,
      descripcion: row.descripcion || null,
      dominioSecuencia: 'VENTA',
      prefijoTipo: row.prefijo || null,
      padding: Number(row.padding || 0),
      tipoSecuencia: row.tipoSecuencia || null,
      clasificacionEmisionId: row.clasificacionEmisionId || null,
      tipoLimiteRegistros: row.tipoLimiteRegistros || null,
      maxRegistrosSecuencia: row.maxRegistrosSecuencia ?? null,
      siguiente: Number(row.siguiente || 0),
      secuencia: Number(row.secuencia || 0),
      proximoConsecutivo: Number(row.proximoConsecutivo || 0),
      totalEmitidos: Number(row.totalRecepciones || 0),
      activo: row.activo !== false,
    }));
    const archivo = {
      exportadoEn: new Date().toISOString(),
      coleccion: 'billingSecuencial',
      endpointGet: '/api/billing/facturacion-soporte-documento',
      objetivo: 'Parametrización operativa de secuencias de venta; no contiene emisiones históricas.',
      filtros: {
        catalogoPadreMongo: { dominioSecuencia: 'VENTA' },
        frontend: { dominioSecuencia: 'VENTA', activo: { $ne: false } },
        billingSecuencialPorTipo: {
          registroKind: 'TIPO_CONFIG',
          codigoConfig: '<CÓDIGO DEL REGISTRO PADRE>',
        },
        excluidos: {
          registroKind: 'EMISION',
          motivo: 'Las emisiones son historial transaccional y no hacen parte del archivo de parametrización.',
        },
      },
      totalRegistros: registros.length,
      registros,
    };
    const blob = new Blob([JSON.stringify(archivo, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `parametrizacion-billing-secuencial-venta-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    URL.revokeObjectURL(url);
    toast.success(`${registros.length} parametrización(es) exportada(s).`);
  }, [tiposEnriquecidos]);


  /** Lee catálogo y parametrización; quien la invoque decide si marca `loading` antes. */
  const leerConfig = useCallback((codigo?: CodigoReferenciaVenta): Promise<void> => Promise.allSettled([
    refrescarCatalogoDocumentos(),
    refrescarTiposEnriquecidos(),
  ])
    .then(([catalogoResult, enriquecidosResult]) => {

      const catalogo = catalogoResult.status === 'fulfilled' ? catalogoResult.value : [];
      const enriquecidos = enriquecidosResult.status === 'fulfilled' ? enriquecidosResult.value : [];

      if (catalogoResult.status === 'rejected') {
        console.error('Error cargando catálogo de secuencias:', catalogoResult.reason);
        toast.error('No se pudo cargar el catálogo de tipos de referencia.');
      } else if (enriquecidosResult.status === 'rejected') {
        console.error('Error cargando parametrización billing:', enriquecidosResult.reason);
        toast.warn('El catálogo cargó, pero no la parametrización en billingSecuencial. Puedes guardar para crearla.');
      }

      if (!catalogo.length) {
        setCodigoSecuencia('');
        setConfig(defaultConfig());
        return;
      }

      const codigoObjetivo = codigo && catalogo.some((r) => r.codigo === codigo)
        ? codigo
        : (tipoInicial && catalogo.some((r) => r.codigo === tipoInicial) ? tipoInicial : catalogo[0]?.codigo);
      if (!codigoObjetivo) {
        setCodigoSecuencia('');
        setConfig(defaultConfig());
        return;
      }
      const found = enriquecidos.find((r) => r.codigo === codigoObjetivo);
      const padre = catalogo.find((r) => r.codigo === codigoObjetivo);
      setCodigoSecuencia(codigoObjetivo);
      setConfig(found
        ? normalizarDesdeParametrizacion({ ...found, codigo: found.codigo || codigoObjetivo })
        : defaultConfig({
          codigo: codigoObjetivo,
          nombre: padre?.nombre || '',
          descripcion: padre?.descripcion || '',
          tipoSecuencia: padre?.tipoSecuencia || undefined,
          facturacionSoporteDocumentoId: padre?.facturacionSoporteDocumentoId,
        }));
    })
    .catch((error) => {
      console.error('Error cargando secuencia de referencia:', error);
      toast.error('No se pudo cargar la secuencia de referencias de venta.');
    })
    .finally(() => { setLoading(false); }), [refrescarCatalogoDocumentos, refrescarTiposEnriquecidos, tipoInicial, normalizarDesdeParametrizacion]);

  /** Recarga marcando `loading` (acciones y tiempo real). */
  const loadConfig = useCallback((codigo?: CodigoReferenciaVenta): Promise<void> => {
    setLoading(true);
    return leerConfig(codigo);
  }, [leerConfig]);


  useParametrizacionRealtime(['secuencias'], () => loadConfig(codigoSecuencia || tipoInicial), open && !saving);

  useInventarioRealtime(async (evento) => {
    if (!open) return;
    const scopes = new Set(evento.scopes || []);
    if (scopes.has('configuracion') || scopes.has('catalogos')) {
      await loadConfig(codigoSecuencia || tipoInicial);
    }
  });


  /** Lee las clasificaciones; la carga se marca durante el render al abrir. */
  const leerClasificaciones = useCallback((): Promise<void> => facturacionSoporteDocumentoService
    .listarClasificacionesEmision('VENTA')
    .then((rows) => { setClasificaciones(rows); })
    .catch((error) => {
      console.error('Error cargando clasificaciones de emisión:', error);
      toast.error('No se pudieron cargar las clasificaciones de emisión.');
      setClasificaciones([]);
    })
    .finally(() => { setCargandoClasificaciones(false); }), []);


  // Al abrir: marca las cargas durante el render (sin cascada desde los efectos).
  useAjustarAlCambiar([open, tipoInicial, leerConfig, leerClasificaciones], () => {
    if (open) { setLoading(true); setCargandoClasificaciones(true); }
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!open) return;
    void leerConfig(tipoInicial);
    void leerClasificaciones();
  }, [open, tipoInicial, leerConfig, leerClasificaciones]);


  useAjustarAlCambiar([nuevoTipoOpen, leerClasificaciones, refrescarTiposEnriquecidos, refrescarCatalogoDocumentos], () => {
    if (nuevoTipoOpen) setCargandoClasificaciones(true);
  }, { incluirMontaje: true });
  useEffect(() => {
    if (!nuevoTipoOpen) return;
    void leerClasificaciones();
    void refrescarTiposEnriquecidos();
    void refrescarCatalogoDocumentos();
  }, [nuevoTipoOpen, leerClasificaciones, refrescarTiposEnriquecidos, refrescarCatalogoDocumentos]);


  // Al cambiar de formulario se cierra la confirmación de reinicio pendiente.
  useAjustarAlCambiar([codigoSeleccionadoFormulario], () => setResetConfirmOpen(false));


  const handleCambioTipoReferencia = (value: CodigoReferenciaVenta): void => {
    setCodigoSecuencia(value);
    void loadConfig(value);
  };


  const abrirModalTipo = (): void => {
    if (codigoSecuencia && config.codigo) {
      const codigo = String(config.codigo).trim().toUpperCase();
      setNuevoTipoDraft(draftDesdeConfig(config, opcionesClasificacion));
      setTipoModalSeleccionado(codigo);
    } else {
      setNuevoTipoDraft(blankNuevoTipoDraft());
      setTipoModalSeleccionado(VALOR_NUEVO_TIPO_MODAL);
    }
    setNuevaClasificacionDraft(blankClasificacionDraft());
    setNuevoTipoOpen(true);
  };


  const handleSeleccionTipoModal = (value: string): void => {
    setTipoModalSeleccionado(value);
    if (value === VALOR_NUEVO_TIPO_MODAL) {
      setNuevoTipoDraft(blankNuevoTipoDraft());
      return;
    }
    const tipo = tiposModalOpciones.find((row) => row.codigo === value);
    if (tipo) {
      setNuevoTipoDraft(draftDesdeConfig(tipo, opcionesClasificacion));
    }
  };


  const esEdicionMismoCodigo = useMemo(() => {
    const codigo = nuevoTipoDraft.codigo.trim().toUpperCase().replace(/\s+/g, '_');
    const original = nuevoTipoDraft.codigoOriginal.trim().toUpperCase();
    return Boolean(original) && codigo === original;
  }, [nuevoTipoDraft.codigo, nuevoTipoDraft.codigoOriginal]);


  const previewModalTipo = useMemo(
    () => formatDocNumero(
      {
        prefijo: nuevoTipoDraft.prefijo.trim().toUpperCase() || 'DOC',
        padding: 6,
      },
      1,
    ),
    [nuevoTipoDraft.prefijo],
  );


  const registrarClasificacionPersonalizada = async (): Promise<void> => {
    const nombre = nuevaClasificacionDraft.nombre.trim().toUpperCase();
    const etiqueta = nuevaClasificacionDraft.etiqueta.trim();
    if (!esCodigoClasificacionValido(nombre)) {
      toast.error('Nombre inválido. Usa A-Z, 0-9 y _ (ej. PRODUCTO_CONTADOR).');
      return;
    }
    if (!etiqueta) {
      toast.error('La etiqueta de la clasificación es obligatoria.');
      return;
    }
    setGuardandoClasificacion(true);
    try {
      const creada = await facturacionSoporteDocumentoService.crearClasificacionEmision({
        nombre,
        etiqueta,
        dominioSecuencia: 'VENTA',
      });
      setClasificaciones((prev) => {
        const sinDuplicado = prev.filter((row) => row.nombre !== creada.nombre);
        return [...sinDuplicado, creada].sort((a, b) => a.id - b.id);
      });
      setNuevoTipoDraft((p) => ({
        ...p,
        clasificacionEmisionId: String(creada.id || ''),
        tipoSecuencia: creada.nombre as TipoSecuenciaEmision,
      }));
      setConfig((p) => ({
        ...p,
        clasificacionEmisionId: creada.id || null,
        tipoSecuencia: creada.nombre as TipoSecuenciaEmision,
      }));
      setNuevaClasificacionDraft(blankClasificacionDraft());
      setAgregarClasificacionOpen(false);
      toast.success(`Clasificación #${creada.id} · ${creada.etiqueta} (${creada.nombre}) agregada.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo agregar la clasificación.');
    } finally {
      setGuardandoClasificacion(false);
    }
  };


  const guardarTipoDesdeModal = async (): Promise<void> => {
    const codigo = nuevoTipoDraft.codigo.trim().toUpperCase().replace(/\s+/g, '_');
    const codigoOriginal = nuevoTipoDraft.codigoOriginal.trim().toUpperCase();
    const nombre = nuevoTipoDraft.nombre.trim();
    const descripcion = nuevoTipoDraft.descripcion.trim();
    const prefijo = nuevoTipoDraft.prefijo.trim().toUpperCase();

    if (!codigo) {
      toast.error('El código del tipo es obligatorio.');
      return;
    }
    if (!/^[A-Z][A-Z0-9_]*$/.test(codigo)) {
      toast.error('El código solo admite letras, números y guion bajo (ej. FACTURA_POS).');
      return;
    }
    if (!nombre) {
      toast.error('El nombre del tipo es obligatorio.');
      return;
    }
    if (!prefijo) {
      toast.error('El prefijo es obligatorio.');
      return;
    }
    const clasificacionEmisionId = String(nuevoTipoDraft.clasificacionEmisionId || '').trim();
    const clasificacionSeleccionada = opcionesClasificacion.find(
      (op) => String(op.id) === clasificacionEmisionId,
    );
    const tipoSecuencia = clasificacionSeleccionada?.nombre
      || normalizarTipoSecuencia(nuevoTipoDraft.tipoSecuencia, opcionesClasificacion);
    if (!clasificacionEmisionId || !clasificacionSeleccionada) {
      toast.error('Selecciona una clasificación de emisión del catálogo.');
      return;
    }

    const editando = Boolean(codigoOriginal) && codigo === codigoOriginal;

    try {
      setCreandoTipo(true);
      const payloadTipo = {
        codigo,
        nombre,
        descripcion: descripcion || `Secuencia ${nombre}.`,
        prefijo,
        tipoSecuencia,
        clasificacionEmisionId,
        activo: true,
      };
      if (editando) {
        await billingSecuencialService.actualizarTipoConfig(codigoOriginal, payloadTipo);
      } else {
        await billingSecuencialService.crearTipoConfig({
          ...payloadTipo,
          dominioSecuencia: 'VENTA',
        });
      }

      await Promise.all([refrescarCatalogoDocumentos(), refrescarTiposEnriquecidos()]);
      setCodigoSecuencia(codigo);
      await loadConfig(codigo);
      setNuevoTipoOpen(false);
      setNuevoTipoDraft(blankNuevoTipoDraft());
      setTipoModalSeleccionado(VALOR_NUEVO_TIPO_MODAL);
      setNuevaClasificacionDraft(blankClasificacionDraft());
      toast.success(
        editando
          ? `Tipo ${nombre} actualizado. Completa la parametrización y pulsa Guardar.`
          : `Tipo ${nombre} creado. Completa la parametrización y pulsa Guardar.`,
      );
      onSaved?.();
    } catch (error) {
      console.error('Error guardando tipo de referencia:', error);
      toast.error(
        error instanceof Error
          ? error.message.replace(/^\[\d+\]\s*/, '')
          : 'No se pudo guardar el tipo de referencia.',
      );
    } finally {
      setCreandoTipo(false);
    }
  };


  const capacidadPorDigitos = useMemo(
    () => capacidadMaximaSecuencia(config.padding),
    [config.padding],
  );


  const maxRegistrosEfectivo = useMemo(
    () => resolverMaxRegistrosEfectivo(config.padding, tipoLimite, config.maxRegistrosSecuencia),
    [config.padding, tipoLimite, config.maxRegistrosSecuencia],
  );


  /** Contador operativo (TIPO_CONFIG): lo que mueve reset / emitir / recalcular. */
  const contadorUltimo = toContadorNoNegativo(config.secuencia, config.siguiente);

  const contadorSiguiente = toContadorNoNegativo(config.siguiente, contadorUltimo);

  // El contador refleja el último emitido; el próximo a emitir es contador + 1.
  const proximoConfig = Number(config.proximoConsecutivo);

  const siguienteEfectivo = sinTipoSeleccionado
    ? 0
    : (Number.isFinite(proximoConfig) && proximoConfig >= 0
      ? Math.floor(proximoConfig)
      : contadorSiguiente + 1);

  /** Emisiones guardadas en BD (no cambian con reset). */
  const emisionesHistoricas = Math.max(0, Number(config.totalRecepciones) || 0);


  const preview = useMemo(
    () => (sinTipoSeleccionado
      ? '—'
      : formatDocNumero({ prefijo: prefijoTipo || 'DOC', padding: config.padding }, siguienteEfectivo)),
    [prefijoTipo, config.padding, siguienteEfectivo, sinTipoSeleccionado],
  );


  const previewTrasReset = useMemo(
    () => formatDocNumero({ prefijo: prefijoTipo || 'DOC', padding: config.padding }, 1),
    [prefijoTipo, config.padding],
  );


  const ejecutarResetSecuencia = async (): Promise<void> => {
    const codigo = codigoSeleccionadoFormulario;
    if (!codigo) {
      toast.error('Selecciona un tipo de referencia antes de resetear.');
      return;
    }

    setReseteando(true);
    try {
      const reseteado = await billingSecuencialService.resetearTipoConfig(codigo, {
        prefijo: prefijoTipo || undefined,
        padding: config.padding,
      });
      validarCodigoRespuestaApi(reseteado, codigo, 'El reset');
      setResetConfirmOpen(false);
      await loadConfig(codigo);
      toast.success(
        `${etiquetaSeleccionada} (${codigo}) reseteado. Histórico archivado y auditado · contador: 0 · próximo: ${previewTrasReset}.`,
      );
    } catch (error) {
      console.error('Error reseteando secuencia:', error);
      toast.error(
        error instanceof Error
          ? error.message.replace(/^\[\d+\]\s*/, '')
          : 'No se pudo resetear la secuencia.',
      );
    } finally {
      setReseteando(false);
    }
  };


  const ejecutarResetTodos = async (): Promise<void> => {
    setProcesandoTodos(true);
    try {
      const resultado = await billingSecuencialService.resetearTodosTiposConfig();
      setResetTodosConfirmOpen(false);
      await loadConfig(codigoSeleccionadoFormulario || tipoInicial);
      if (resultado.errores?.length) {
        // Las facturas electrónicas sin ciclo completo quedan fuera: se nombran con su motivo.
        toast.warn(
          `Reseteados ${resultado.reseteados}/${resultado.total}. `
          + `${resultado.errores.length} sin resetear: ${resultado.errores.map((e) => `${e.codigo} (${e.msg})`).join('; ')}`,
        );
      } else {
        toast.success(`Se resetearon ${resultado.reseteados} secuencias (histórico archivado y auditado, próximo consecutivo: 1).`);
      }
    } catch (error) {
      console.error('Error reseteando todas las secuencias:', error);
      toast.error(
        error instanceof Error
          ? error.message.replace(/^\[\d+\]\s*/, '')
          : 'No se pudieron resetear todas las secuencias.',
      );
    } finally {
      setProcesandoTodos(false);
    }
  };


  const ejecutarRecalcularTodos = async (): Promise<void> => {
    setProcesandoTodos(true);
    try {
      const resultado = await billingSecuencialService.recalcularTodosTiposConfig();
      await loadConfig(codigoSeleccionadoFormulario || tipoInicial);
      if (resultado.errores?.length) {
        toast.warn(
          `Recalculados ${resultado.recalculados}/${resultado.total}. `
          + `${resultado.errores.length} con error.`,
        );
      } else {
        toast.success(`Se recalcularon ${resultado.recalculados} secuencias en billingSecuencial.`);
      }
    } catch (error) {
      console.error('Error recalculando todas las secuencias:', error);
      toast.error(
        error instanceof Error
          ? error.message.replace(/^\[\d+\]\s*/, '')
          : 'No se pudieron recalcular todas las secuencias.',
      );
    } finally {
      setProcesandoTodos(false);
    }
  };


  const limiteAlcanzado = conLimite
    && maxRegistrosEfectivo != null
    && emisionesHistoricas >= maxRegistrosEfectivo;

  const disponibles = conLimite && maxRegistrosEfectivo != null
    ? Math.max(0, maxRegistrosEfectivo - emisionesHistoricas)
    : null;


  const save = async (): Promise<void> => {
    const codigo = codigoSeleccionadoFormulario;
    if (!codigo) {
      toast.error('Selecciona un tipo de referencia antes de guardar.');
      return;
    }
    const prefijo = String(
      tipoSeleccionado?.prefijo
      || config.prefijo
      || derivarPrefijoDesdeCodigo(codigo),
    ).trim().toUpperCase();
    const padding = clampSequenceDigits(config.padding);
    const limiteTipo = normalizarTipoLimite(config.tipoLimiteRegistros);
    const maxRegistrosSecuencia = limiteTipo === 'CON_LIMITE'
      ? resolverMaxRegistrosEfectivo(
        padding,
        limiteTipo,
        Math.max(1, Number(config.maxRegistrosSecuencia) || maxRegistrosEfectivo || 1),
      )
      : null;
    const nombre = String(config.nombre || tipoSeleccionado?.nombre || '').trim();
    const descripcion = String(config.descripcion || tipoSeleccionado?.descripcion || '').trim();

    if (!nombre) {
      toast.error('El nombre del tipo es obligatorio.');
      return;
    }
    if (!prefijo) {
      toast.error('El tipo no tiene prefijo. Edítalo con Nuevo tipo antes de guardar la parametrización.');
      return;
    }
    if (limiteTipo === 'CON_LIMITE' && maxRegistrosSecuencia! > capacidadPorDigitos) {
      toast.error(`El máximo de registros no puede superar ${capacidadPorDigitos.toLocaleString('es-CO')} (${padding} dígitos).`);
      return;
    }

    try {
      setSaving(true);
      const guardado = await billingSecuencialService.actualizarTipoConfig(codigo, {
        codigo,
        nombre,
        descripcion: descripcion || `Secuencia ${nombre}.`,
        prefijo,
        padding,
        dominioSecuencia: 'VENTA',
        tipoSecuencia: normalizarTipoSecuencia(config.tipoSecuencia || tipoSeleccionado?.tipoSecuencia, opcionesClasificacion),
        tipoLimiteRegistros: limiteTipo,
        maxRegistrosSecuencia,
        activo: true,
        sincronizacionAutomatica: config.sincronizacionAutomatica !== false,
      });
      validarCodigoRespuestaApi(guardado, codigo, 'El guardado');
      setCodigoSecuencia(codigo);
      setConfig(normalizarDesdeParametrizacion(guardado));
      toast.success(`Parametrización de ${etiquetaTipo(guardado)} guardada en billingSecuencial (TIPO_CONFIG).`);

      await loadConfig(codigo);
      onSaved?.();
      onOpenChange(false);
    } catch (error) {
      console.error('Error guardando secuencia Wompi:', error);
      toast.error(
        error instanceof Error
          ? error.message.replace(/^\[\d+\]\s*/, '')
          : 'No se pudo guardar la secuencia.',
      );
    } finally {
      setSaving(false);
    }
  };

  return {
    realtimeConnected,
    opcionesClasificacion,
    tiposModalOpciones,
    esNuevoTipoModal,
    metaTipo,
    sinTiposConfigurados,
    codigoSeleccionadoFormulario,
    sinTipoSeleccionado,
    tipoLimite,
    conLimite,
    esProductosContador,
    tipoSeleccionado,
    etiquetaSeleccionada,
    codigoActivo,
    prefijoTipo,
    filasResumen,
    exportarParametrizacion,
    loadConfig,
    handleCambioTipoReferencia,
    abrirModalTipo,
    handleSeleccionTipoModal,
    esEdicionMismoCodigo,
    previewModalTipo,
    registrarClasificacionPersonalizada,
    guardarTipoDesdeModal,
    capacidadPorDigitos,
    maxRegistrosEfectivo,
    contadorUltimo,
    siguienteEfectivo,
    emisionesHistoricas,
    preview,
    previewTrasReset,
    ejecutarResetSecuencia,
    ejecutarResetTodos,
    ejecutarRecalcularTodos,
    limiteAlcanzado,
    disponibles,
    save,
    codigoSecuencia,
    loading,
    setLoading,
    saving,
    reseteando,
    resetConfirmOpen,
    setResetConfirmOpen,
    resetTodosConfirmOpen,
    setResetTodosConfirmOpen,
    procesandoTodos,
    nuevoTipoOpen,
    setNuevoTipoOpen,
    creandoTipo,
    nuevoTipoDraft,
    setNuevoTipoDraft,
    tipoModalSeleccionado,
    setTipoModalSeleccionado,
    catalogoDocumentos,
    tiposEnriquecidos,
    config,
    setConfig,
    clasificaciones,
    cargandoClasificaciones,
    guardandoClasificacion,
    agregarClasificacionOpen,
    setAgregarClasificacionOpen,
    nuevaClasificacionDraft,
    setNuevaClasificacionDraft,
  };
}

/** Forma del estado y acciones que devuelve `useVentaWompiSecuenciaModal` (la usan los componentes de sección). */
export type VentaWompiSecuenciaModalEstado = ReturnType<typeof useVentaWompiSecuenciaModal>;
