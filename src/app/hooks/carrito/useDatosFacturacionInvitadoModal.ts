import React, { useEffect, useMemo, useRef, useState } from 'react';
import terceroService from '@/app/services/terceroService';
import { toast } from 'react-toastify';
import { DATOS_FACTURACION_INVITADO_KEY } from '@/app/utils/billingStorageKey';
import { getCarritoCatalogosFacturacion } from '@/app/services/comun/datosFacturacionInvitadoModalService';
import { TipoPersonaFacturacion, DatosFacturacionInvitado, FacturacionDraft, INITIAL_DRAFT, FacturacionCatalogos, PROGRESO_FACTURACION_KEY, ProgresoFacturacion, leerProgresoFacturacion, limpiarProgresoFacturacion, esDocumentoEmpresa, readDatosFacturacionInvitado, DatosFacturacionInvitadoModalProps } from "@/app/services/carrito/facturacionInvitadoFormulario.ts";

/**
 * Estado, efectos y acciones de DatosFacturacionInvitadoModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useDatosFacturacionInvitadoModal(props: DatosFacturacionInvitadoModalProps) {
  const { open, onContinue, persistDraft = false, initialData = null, permitirOtro = false } = props;

  const [facturarOtro, setFacturarOtro] = useState(false);
  const [draft, setDraft] = useState<FacturacionDraft>(INITIAL_DRAFT);

  const enviandoRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);

  const [catalogos, setCatalogos] = useState<FacturacionCatalogos>({ tiposDocumento: [], departamentos: [] });

  const [loadingCatalogos, setLoadingCatalogos] = useState(false);

  const [catalogosError, setCatalogosError] = useState('');

  const [formError, setFormError] = useState('');

  const [buscandoTercero, setBuscandoTercero] = useState(false);

  const [terceroEncontrado, setTerceroEncontrado] = useState(false);

  const [bloqueadoPorPerfilCliente, setBloqueadoPorPerfilCliente] = useState(false);

  const [requiereVerificacion, setRequiereVerificacion] = useState(false);

  const [correoEnmascarado, setCorreoEnmascarado] = useState('');

  const [codigoEnviado, setCodigoEnviado] = useState(false);

  const [codigoVerificacion, setCodigoVerificacion] = useState('');

  const [verificandoCodigo, setVerificandoCodigo] = useState(false);

  /** Documento restaurado del progreso guardado: no se vuelve a consultar ni a reiniciar su verificación. */
  const documentoRestauradoRef = useRef('');


  /**
   * El servidor puede devolver departamento/ciudad solo por nombre (o el id del departamento sin el de la ciudad).
   * Se resuelven contra el catálogo para que los selectores queden seleccionados y la ciudad no se pierda.
   */
  const resolverUbicacion = (tercero: { departamento?: string; ciudad?: string; departamentoId?: string; ciudadId?: string }, departamentos = catalogos.departamentos) => {
    const norm = (v?: string): string => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toUpperCase();
    const deptos = departamentos;
    const depto =
      deptos.find((d) => tercero.departamentoId && d.departamentoId === String(tercero.departamentoId))
      || deptos.find((d) => tercero.departamento && norm(d.nombre) === norm(tercero.departamento))
      || deptos.find((d) => tercero.ciudadId && d.ciudades.some((c) => c.ciudadId === String(tercero.ciudadId)));
    const ciudad =
      depto?.ciudades.find((c) => tercero.ciudadId && c.ciudadId === String(tercero.ciudadId))
      || depto?.ciudades.find((c) => tercero.ciudad && norm(c.nombre) === norm(tercero.ciudad));
    return {
      departamentoId: depto?.departamentoId || String(tercero.departamentoId || ''),
      departamento: depto?.nombre || String(tercero.departamento || ''),
      ciudadId: ciudad?.ciudadId || '',
      ciudad: ciudad?.nombre || String(tercero.ciudad || ''),
    };
  };


  const aplicarTercero = (tercero: NonNullable<Awaited<ReturnType<typeof terceroService.validarCodigoVerificacion>>['data']>, bloqueado: boolean): void => {
    setBloqueadoPorPerfilCliente(bloqueado);
    setTerceroEncontrado(true);
    setRequiereVerificacion(false);
    setDraft((current) => ({
      ...current,
      ...tercero,
      ...resolverUbicacion(tercero),
      terceroId: tercero.terceroId || tercero.iud || '',
      numeroDocumento: current.numeroDocumento,
      tipoPersona: bloqueado ? 'NATURAL' : current.tipoPersona,
    }));
  };


  const solicitarCodigo = async (): Promise<void> => {
    try {
      setVerificandoCodigo(true);
      const r = await terceroService.solicitarCodigoVerificacion(draft.numeroDocumento.trim());
      setCorreoEnmascarado(r.correoEnmascarado || correoEnmascarado);
      setCodigoEnviado(true);
      setCodigoVerificacion('');
      toast.success(`Código enviado a ${r.correoEnmascarado || 'tu correo registrado'}.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo enviar el código.');
    } finally {
      setVerificandoCodigo(false);
    }
  };


  const validarCodigo = async (): Promise<void> => {
    try {
      setVerificandoCodigo(true);
      const r = await terceroService.validarCodigoVerificacion(draft.numeroDocumento.trim(), codigoVerificacion.trim());
      if (r.data) {
        aplicarTercero(r.data, r.edicionIdentidadBloqueada);
        toast.success('Identidad verificada. Datos autocompletados.');
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo validar el código.');
    } finally {
      setVerificandoCodigo(false);
    }
  };


  useEffect(() => {
    if (!open) return;
    if (permitirOtro) {
      // Los datos de la cuenta tienen prioridad sobre borradores de compras anteriores.
      setFacturarOtro(false);
      setDraft({ ...INITIAL_DRAFT, ...(initialData || {}) });
      setTerceroEncontrado(Boolean(initialData?.terceroId));
      setBloqueadoPorPerfilCliente(false);
      setRequiereVerificacion(false);
      setCodigoEnviado(false);
      setCodigoVerificacion('');
      documentoRestauradoRef.current = '';
    } else if (persistDraft) {
      const saved = readDatosFacturacionInvitado();
      if (saved) setDraft((current) => ({ ...current, ...saved }));
    } else {
      const progreso = leerProgresoFacturacion();
      if (progreso?.draft?.numeroDocumento) {
        documentoRestauradoRef.current = progreso.draft.numeroDocumento.trim();
        setDraft({ ...INITIAL_DRAFT, ...progreso.draft });
        setRequiereVerificacion(progreso.requiereVerificacion);
        setCorreoEnmascarado(progreso.correoEnmascarado);
        setCodigoEnviado(progreso.codigoEnviado);
        setTerceroEncontrado(progreso.terceroEncontrado);
        setBloqueadoPorPerfilCliente(progreso.bloqueadoPorPerfilCliente);
      } else {
        setDraft({ ...INITIAL_DRAFT, ...(initialData || {}) });
        setTerceroEncontrado(false);
        setBloqueadoPorPerfilCliente(false);
      }
    }
    setLoadingCatalogos(true);
    setCatalogosError('');
    getCarritoCatalogosFacturacion()
      .then((response) => {
        const next = response?.data as FacturacionCatalogos;
        setCatalogos(next);
        setDraft((current) => ({
          ...current,
          ...resolverUbicacion(current, next.departamentos),
          tipoDocumento: next.tiposDocumento.some((tipo) => tipo.codigo === current.tipoDocumento)
            ? current.tipoDocumento
            : next.tiposDocumento.find((tipo) => !esDocumentoEmpresa(tipo))?.codigo || next.tiposDocumento[0]?.codigo || '',
        }));
      })
      .catch(() => setCatalogosError('No se pudieron cargar los catalogos parametrizados.'))
      .finally(() => setLoadingCatalogos(false));
  }, [open, persistDraft, initialData, permitirOtro]);


  const tiposDocumentoDisponibles = useMemo(() => {
    const filtrados = catalogos.tiposDocumento.filter((tipo) =>
      draft.tipoPersona === 'JURIDICA' ? esDocumentoEmpresa(tipo) : !esDocumentoEmpresa(tipo)
    );
    return filtrados.length ? filtrados : catalogos.tiposDocumento;
  }, [catalogos.tiposDocumento, draft.tipoPersona]);


  const ciudadesDisponibles = useMemo(
    () => catalogos.departamentos.find((item) => item.departamentoId === draft.departamentoId)?.ciudades || [],
    [catalogos.departamentos, draft.departamentoId]
  );


  const validacionDocumento = useMemo(
    () => catalogos.tiposDocumento.find((tipo) => tipo.codigo === draft.tipoDocumento)?.validacion,
    [catalogos.tiposDocumento, draft.tipoDocumento]
  );


  const setField = (field: keyof FacturacionDraft, value: string): void => {
    setDraft((current) => ({ ...current, [field]: value }));
  };


  useEffect(() => {
    if (!open || !draft.tipoDocumento || !draft.numeroDocumento || !validacionDocumento) return;
    // La identidad de la cuenta fue obtenida del endpoint autenticado; no requiere verificar su propio documento otra vez.
    if (permitirOtro && !facturarOtro && draft.numeroDocumento === initialData?.numeroDocumento) return;
    const numero = draft.numeroDocumento.trim();
    const longitudValida = numero.length >= validacionDocumento.minLength && numero.length <= validacionDocumento.maxLength;
    const formatoValido = validacionDocumento.soloNumeros ? /^\d+$/.test(numero) : /^[a-zA-Z0-9]+$/.test(numero);
    if (!longitudValida || !formatoValido) {
      setTerceroEncontrado(false);
      setBloqueadoPorPerfilCliente(false);
      setRequiereVerificacion(false);
      setCodigoEnviado(false);
      return;
    }

    // Progreso restaurado: conserva el estado de verificación (código enviado / tercero verificado).
    if (documentoRestauradoRef.current === numero) return;
    documentoRestauradoRef.current = '';

    setRequiereVerificacion(false);
    setCodigoEnviado(false);
    setCodigoVerificacion('');
    let cancelado = false;
    const timeoutId = window.setTimeout(() => {
      setBuscandoTercero(true);
      terceroService.buscarPorDocumento(numero)
        .then(({ requiereVerificacion: requiere, correoEnmascarado: correo, edicionIdentidadBloqueada }) => {
          if (cancelado) return;
          setBloqueadoPorPerfilCliente(edicionIdentidadBloqueada);
          setTerceroEncontrado(false);
          setRequiereVerificacion(Boolean(requiere));
          setCorreoEnmascarado(correo || '');
          // Sin verificación no se autocompleta nada: el documento ya existe y sus datos son privados.
          setDraft((current) => ({ ...current, terceroId: '' }));
        })
        .catch(() => {
          if (cancelado) return;
          setTerceroEncontrado(false);
          setBloqueadoPorPerfilCliente(false);
        })
        .finally(() => { if (!cancelado) setBuscandoTercero(false); });
    }, 450);

    return () => { cancelado = true; window.clearTimeout(timeoutId); };
  }, [draft.numeroDocumento, draft.tipoDocumento, open, validacionDocumento, permitirOtro, facturarOtro, initialData?.numeroDocumento]);


  useEffect(() => {
    if (!open || persistDraft || !draft.numeroDocumento.trim()) return;
    const progreso: ProgresoFacturacion = {
      draft,
      requiereVerificacion,
      correoEnmascarado,
      codigoEnviado,
      terceroEncontrado,
      bloqueadoPorPerfilCliente,
    };
    try {
      sessionStorage.setItem(PROGRESO_FACTURACION_KEY, JSON.stringify(progreso));
    } catch {
      /* sessionStorage no disponible */
    }
  }, [open, persistDraft, draft, requiereVerificacion, correoEnmascarado, codigoEnviado, terceroEncontrado, bloqueadoPorPerfilCliente]);


  const handleTipoPersona =(tipoPersona: TipoPersonaFacturacion): void => {
    const disponibles = catalogos.tiposDocumento.filter((tipo) =>
      tipoPersona === 'JURIDICA' ? esDocumentoEmpresa(tipo) : !esDocumentoEmpresa(tipo)
    );
    setDraft((current) => ({
      ...current,
      tipoPersona,
      tipoDocumento: disponibles[0]?.codigo || catalogos.tiposDocumento[0]?.codigo || '',
    }));
  };


  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (enviandoRef.current) return;
    setFormError('');
    if (!draft.tipoDocumento || !draft.departamentoId || !draft.ciudadId) {
      setFormError('Selecciona el tipo de documento, el departamento y la ciudad.');
      return;
    }
    if (validacionDocumento) {
      const numero = draft.numeroDocumento.trim();
      const longitudValida = numero.length >= validacionDocumento.minLength && numero.length <= validacionDocumento.maxLength;
      const formatoValido = validacionDocumento.soloNumeros ? /^\d+$/.test(numero) : /^[a-zA-Z0-9]+$/.test(numero);
      if (!longitudValida || !formatoValido) {
        setFormError(`El numero de documento debe tener ${validacionDocumento.descripcion}.`);
        return;
      }
    }
    const common = {
      esTerceroAlterno: permitirOtro && facturarOtro,
      terceroId: draft.terceroId || undefined,
      tipoPersona: draft.tipoPersona,
      tipoDocumento: draft.tipoDocumento.trim(),
      numeroDocumento: draft.numeroDocumento.trim(),
      email: draft.email.trim(),
      telefono: draft.telefono.trim(),
      direccion: draft.direccion.trim(),
      ciudad: draft.ciudad.trim(),
      departamento: draft.departamento.trim(),
      ciudadId: draft.ciudadId.trim(),
      departamentoId: draft.departamentoId.trim(),
      pais: 'CO' as const,
    };
    const payload: DatosFacturacionInvitado = draft.tipoPersona === 'NATURAL'
      ? { ...common, tipoPersona: 'NATURAL', nombreCompleto: draft.nombreCompleto.trim() }
      : { ...common, tipoPersona: 'JURIDICA', dv: draft.dv.trim(), razonSocial: draft.razonSocial.trim() };

    if (persistDraft) {
      sessionStorage.setItem(DATOS_FACTURACION_INVITADO_KEY, JSON.stringify(payload));
    }
    enviandoRef.current = true;
    setSubmitting(true);
    try {
      await onContinue(payload);
      limpiarProgresoFacturacion();
    } finally {
      enviandoRef.current = false;
      setSubmitting(false);
    }
  };

  /** Cambiar destinatario limpia datos y verificaciones sin modificar el perfil de la cuenta. */
  const cambiarDestinatario = (otro: boolean) => {
    setFacturarOtro(otro);
    limpiarProgresoFacturacion();
    documentoRestauradoRef.current = '';
    setDraft({ ...INITIAL_DRAFT, ...(!otro ? initialData || {} : {}) });
    setTerceroEncontrado(!otro && Boolean(initialData?.terceroId));
    setBloqueadoPorPerfilCliente(false);
    setRequiereVerificacion(false);
    setCodigoEnviado(false);
    setCodigoVerificacion('');
    setBuscandoTercero(false);
    setFormError('');
  };


  return {
    facturarOtro,
    cambiarDestinatario,
    solicitarCodigo,
    validarCodigo,
    tiposDocumentoDisponibles,
    ciudadesDisponibles,
    validacionDocumento,
    setField,
    handleTipoPersona,
    handleSubmit,
    draft,
    setDraft,
    submitting,
    catalogos,
    loadingCatalogos,
    catalogosError,
    formError,
    buscandoTercero,
    terceroEncontrado,
    bloqueadoPorPerfilCliente,
    requiereVerificacion,
    correoEnmascarado,
    codigoEnviado,
    codigoVerificacion,
    setCodigoVerificacion,
    verificandoCodigo,
  };
}
