import React, { useEffect, useMemo, useRef, useState } from 'react';
import terceroService from '@/app/services/terceroService';
import { toast } from 'react-toastify';
import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { conservarElementos } from '@/app/utils/conservarIgual';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { DATOS_FACTURACION_INVITADO_KEY } from '@/app/utils/billingStorageKey';
import { getCarritoCatalogosFacturacion } from '@/app/services/comun/datosFacturacionInvitadoModalService';
import { TipoPersonaFacturacion, DatosFacturacionInvitado, FacturacionDraft, INITIAL_DRAFT, FacturacionCatalogos, PROGRESO_FACTURACION_KEY, ProgresoFacturacion, leerProgresoFacturacion, limpiarProgresoFacturacion, esDocumentoEmpresa, readDatosFacturacionInvitado, DatosFacturacionInvitadoModalProps } from './datosFacturacionInvitadoModalTipos';

/** El número cumple la longitud y el formato que pide su tipo de documento. */
const numeroValido = (
  numero: string,
  validacion: NonNullable<FacturacionCatalogos['tiposDocumento'][number]['validacion']>
): boolean =>
  numero.length >= validacion.minLength && numero.length <= validacion.maxLength
  && (validacion.soloNumeros ? /^\d+$/.test(numero) : /^[a-zA-Z0-9]+$/.test(numero));

/**
 * Estado, efectos y acciones de DatosFacturacionInvitadoModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useDatosFacturacionInvitadoModal(props: DatosFacturacionInvitadoModalProps) {
  const { open, onContinue, persistDraft = false, initialData = null } = props;

  const [draft, setDraft] = useState<FacturacionDraft>(INITIAL_DRAFT);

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
  const resolverUbicacion = (tercero: { departamento?: string; ciudad?: string; departamentoId?: string; ciudadId?: string }) => {
    const norm = (v?: string): string => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toUpperCase();
    const deptos = catalogos.departamentos;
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


  // Documento del último progreso restaurado; un efecto lo pasa al ref antes de la verificación.
  const [restaurado, setRestaurado] = useState<{ numero: string } | null>(null);

  // Al abrir (o cambiar los datos sugeridos) se restaura el borrador y se marca la carga de catálogos durante el render.
  useAjustarAlCambiar([open, persistDraft, initialData], () => {
    if (!open) return;
    if (persistDraft) {
      const saved = readDatosFacturacionInvitado();
      if (saved) setDraft((current) => ({ ...current, ...saved }));
    } else {
      const progreso = leerProgresoFacturacion();
      if (progreso?.draft?.numeroDocumento) {
        setRestaurado({ numero: progreso.draft.numeroDocumento.trim() });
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
  }, { incluirMontaje: true });

  useEffect(() => {
    if (restaurado) documentoRestauradoRef.current = restaurado.numero;
  }, [restaurado]);

  useEffect(() => {
    if (!open) return;
    getCarritoCatalogosFacturacion()
      .then((response) => {
        const next = response?.data as FacturacionCatalogos;
        setCatalogos(next);
        setDraft((current) => ({
          ...current,
          tipoDocumento: next.tiposDocumento.some((tipo) => tipo.codigo === current.tipoDocumento)
            ? current.tipoDocumento
            : next.tiposDocumento.find((tipo) => !esDocumentoEmpresa(tipo))?.codigo || next.tiposDocumento[0]?.codigo || '',
        }));
      })
      .catch(() => setCatalogosError('No se pudieron cargar los catalogos parametrizados.'))
      .finally(() => setLoadingCatalogos(false));
  }, [open, persistDraft, initialData]);

  /**
   * Recarga silenciosa de tipos de documento y ubicaciones con el diálogo abierto. No toca el borrador y
   * conserva los elementos sin cambios para no reiniciar la verificación por código en curso.
   */
  const recargarCatalogos = (): void => {
    if (!open) return;
    void getCarritoCatalogosFacturacion()
      .then((response) => {
        const next = response?.data as FacturacionCatalogos | undefined;
        if (!next) return;
        setCatalogos((previo) => {
          const tiposDocumento = conservarElementos(previo.tiposDocumento, next.tiposDocumento);
          const departamentos = conservarElementos(previo.departamentos, next.departamentos);
          return tiposDocumento === previo.tiposDocumento && departamentos === previo.departamentos
            ? previo
            : { ...next, tiposDocumento, departamentos };
        });
        setCatalogosError('');
      })
      .catch(() => undefined);
  };

  // `catalogosPerfil` llega también a invitados: el canal público lo repite como evento de dominio.
  useEventoRealtime('catalogosPerfil', recargarCatalogos);
  useContenidoPublicoEnVivo('ubicacion-colombia', recargarCatalogos);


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


  // Un documento incompleto o mal formado reinicia la verificación durante el render.
  useAjustarAlCambiar([draft.numeroDocumento, draft.tipoDocumento, open, validacionDocumento], () => {
    if (!open || !draft.tipoDocumento || !draft.numeroDocumento || !validacionDocumento) return;
    if (numeroValido(draft.numeroDocumento.trim(), validacionDocumento)) return;
    setTerceroEncontrado(false);
    setBloqueadoPorPerfilCliente(false);
    setRequiereVerificacion(false);
    setCodigoEnviado(false);
  });

  useEffect(() => {
    if (!open || !draft.tipoDocumento || !draft.numeroDocumento || !validacionDocumento) return;
    const numero = draft.numeroDocumento.trim();
    if (!numeroValido(numero, validacionDocumento)) return;

    // Progreso restaurado: conserva el estado de verificación (código enviado / tercero verificado).
    if (documentoRestauradoRef.current === numero) return;
    documentoRestauradoRef.current = '';

    setRequiereVerificacion(false);
    setCodigoEnviado(false);
    setCodigoVerificacion('');
    const timeoutId = window.setTimeout(() => {
      setBuscandoTercero(true);
      terceroService.buscarPorDocumento(numero)
        .then(({ requiereVerificacion: requiere, correoEnmascarado: correo, edicionIdentidadBloqueada }) => {
          setBloqueadoPorPerfilCliente(edicionIdentidadBloqueada);
          setTerceroEncontrado(false);
          setRequiereVerificacion(Boolean(requiere));
          setCorreoEnmascarado(correo || '');
          // Sin verificación no se autocompleta nada: el documento ya existe y sus datos son privados.
          setDraft((current) => ({ ...current, terceroId: '' }));
        })
        .catch(() => {
          setTerceroEncontrado(false);
          setBloqueadoPorPerfilCliente(false);
        })
        .finally(() => setBuscandoTercero(false));
    }, 450);

    return () => window.clearTimeout(timeoutId);
  }, [draft.numeroDocumento, draft.tipoDocumento, open, validacionDocumento]);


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
    setSubmitting(true);
    try {
      await onContinue(payload);
      limpiarProgresoFacturacion();
    } finally {
      setSubmitting(false);
    }
  };

  return {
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
