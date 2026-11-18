import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, UserRound } from 'lucide-react';
import { apiFetchPublic } from '@/app/services/api';
import terceroService from '@/app/services/terceroService';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { DATOS_FACTURACION_INVITADO_KEY } from '@/app/utils/billingStorageKey';
export { DATOS_FACTURACION_INVITADO_KEY } from '@/app/utils/billingStorageKey';

export type TipoPersonaFacturacion = 'NATURAL' | 'JURIDICA';

export interface DatosFacturacionBase {
  terceroId?: string;
  /** true: aplica solo a esta factura y no reemplaza el tercero registrado del usuario. */
  esTerceroAlterno?: boolean;
  tipoPersona: TipoPersonaFacturacion;
  tipoDocumento: string;
  numeroDocumento: string;
  email: string;
  telefono: string;
  direccion: string;
  ciudad: string;
  departamento: string;
  ciudadId: string;
  departamentoId: string;
  pais: 'CO';
}

export interface DatosFacturacionNatural extends DatosFacturacionBase {
  tipoPersona: 'NATURAL';
  nombreCompleto: string;
}

export interface DatosFacturacionJuridica extends DatosFacturacionBase {
  tipoPersona: 'JURIDICA';
  dv: string;
  razonSocial: string;
}

export type DatosFacturacionInvitado = DatosFacturacionNatural | DatosFacturacionJuridica;

interface FacturacionDraft {
  terceroId: string;
  tipoPersona: TipoPersonaFacturacion;
  tipoDocumento: string;
  numeroDocumento: string;
  nombreCompleto: string;
  dv: string;
  razonSocial: string;
  email: string;
  telefono: string;
  direccion: string;
  ciudad: string;
  departamento: string;
  ciudadId: string;
  departamentoId: string;
  pais: 'CO';
}

const INITIAL_DRAFT: FacturacionDraft = {
  terceroId: '',
  tipoPersona: 'NATURAL',
  tipoDocumento: '',
  numeroDocumento: '',
  nombreCompleto: '',
  dv: '',
  razonSocial: '',
  email: '',
  telefono: '',
  direccion: '',
  ciudad: '',
  departamento: '',
  ciudadId: '',
  departamentoId: '',
  pais: 'CO',
};

interface TipoDocumentoCatalogo {
  id: string;
  codigo: string;
  nombre: string;
  validacion: ValidacionDocumento;
}

interface ValidacionDocumento {
  minLength: number;
  maxLength: number;
  soloNumeros: boolean;
  descripcion: string;
}

interface CiudadCatalogo {
  ciudadId: string;
  nombre: string;
}

interface DepartamentoCatalogo {
  departamentoId: string;
  nombre: string;
  ciudades: CiudadCatalogo[];
}

interface FacturacionCatalogos {
  tiposDocumento: TipoDocumentoCatalogo[];
  departamentos: DepartamentoCatalogo[];
}

/**
 * Progreso del formulario (datos + verificación de identidad por código) para sobrevivir a que el
 * usuario salga a su correo y vuelva: el mini carrito o la página pueden desmontar el modal y,
 * sin esto, se perdería el documento y el código ya solicitado.
 */
const PROGRESO_FACTURACION_KEY = 'mabs:facturacion-modal-progreso';

interface ProgresoFacturacion {
  draft: FacturacionDraft;
  requiereVerificacion: boolean;
  correoEnmascarado: string;
  codigoEnviado: boolean;
  terceroEncontrado: boolean;
  bloqueadoPorPerfilCliente: boolean;
}

const leerProgresoFacturacion = (): ProgresoFacturacion | null => {
  try {
    const saved = sessionStorage.getItem(PROGRESO_FACTURACION_KEY);
    return saved ? (JSON.parse(saved) as ProgresoFacturacion) : null;
  } catch {
    return null;
  }
};

const limpiarProgresoFacturacion = (): void => {
  try {
    sessionStorage.removeItem(PROGRESO_FACTURACION_KEY);
  } catch {
    /* sessionStorage no disponible */
  }
};

const esDocumentoEmpresa =(tipo: TipoDocumentoCatalogo): boolean => {
  const texto = `${tipo.codigo} ${tipo.nombre}`.toUpperCase();
  return texto.includes('NIT') || tipo.codigo === '31';
};

export const readDatosFacturacionInvitado = (): DatosFacturacionInvitado | null => {
  const saved = sessionStorage.getItem(DATOS_FACTURACION_INVITADO_KEY);
  if (!saved) return null;
  try {
    return JSON.parse(saved) as DatosFacturacionInvitado;
  } catch {
    sessionStorage.removeItem(DATOS_FACTURACION_INVITADO_KEY);
    return null;
  }
};

interface DatosFacturacionInvitadoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onContinue: (datosFacturacion: DatosFacturacionInvitado) => Promise<void> | void;
  /** Si false (default), no lee ni guarda tercero en sessionStorage. */
  persistDraft?: boolean;
  initialData?: Partial<DatosFacturacionInvitado> | null;
}

export default function DatosFacturacionInvitadoModal({
  open,
  onOpenChange,
  onContinue,
  persistDraft = false,
  initialData = null,
}: DatosFacturacionInvitadoModalProps): React.ReactElement {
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

  useEffect(() => {
    if (!open) return;
    if (persistDraft) {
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
    apiFetchPublic('/api/carrito/catalogos/facturacion', { method: 'GET' })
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto overscroll-contain sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Datos para facturacion</DialogTitle>
          <DialogDescription>
            Completa los datos que se incluiran en la factura de tu compra.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant={draft.tipoPersona === 'NATURAL' ? 'default' : 'outline'}
              disabled={bloqueadoPorPerfilCliente}
              onClick={() => handleTipoPersona('NATURAL')}
            >
              <UserRound className="mr-2 h-4 w-4" />
              Persona natural
            </Button>
            <Button
              type="button"
              variant={draft.tipoPersona === 'JURIDICA' ? 'default' : 'outline'}
              disabled={bloqueadoPorPerfilCliente}
              onClick={() => handleTipoPersona('JURIDICA')}
            >
              <Building2 className="mr-2 h-4 w-4" />
              Empresa
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="factura-tipo-documento">Tipo de documento</Label>
              <Select
                value={draft.tipoDocumento}
                onValueChange={(value) => setField('tipoDocumento', value)}
                disabled={loadingCatalogos || bloqueadoPorPerfilCliente}
              >
                <SelectTrigger id="factura-tipo-documento">
                  <SelectValue placeholder="Selecciona tipo" />
                </SelectTrigger>
                <SelectContent>
                  {tiposDocumentoDisponibles.map((tipo) => (
                    <SelectItem key={tipo.id} value={tipo.codigo}>{tipo.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="factura-numero-documento">Numero de documento</Label>
              <Input
                id="factura-numero-documento"
                required
                inputMode={validacionDocumento?.soloNumeros ? 'numeric' : 'text'}
                minLength={validacionDocumento?.minLength}
                maxLength={validacionDocumento?.maxLength}
                pattern={validacionDocumento?.soloNumeros ? '[0-9]+' : '[a-zA-Z0-9]+'}
                value={draft.numeroDocumento}
                readOnly={bloqueadoPorPerfilCliente}
                onChange={(e) => {
                  const limpio = validacionDocumento?.soloNumeros
                    ? e.target.value.replace(/\D/g, '')
                    : e.target.value.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
                  setField('numeroDocumento', limpio);
                }}
              />
              {validacionDocumento ? <p className="text-xs text-muted-foreground">{validacionDocumento.descripcion}</p> : null}
              {buscandoTercero ? <p className="text-xs text-muted-foreground">Consultando tercero...</p> : null}
              {requiereVerificacion && !terceroEncontrado ? (
                <div className="space-y-2 rounded-md border border-primary/40 p-3">
                  <p className="text-xs">
                    Este documento ya está registrado. Para completar tus datos, verifica tu identidad con un código
                    enviado a {correoEnmascarado || 'tu correo registrado'}.
                  </p>
                  {codigoEnviado ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <Input
                        aria-label="Código de verificación"
                        inputMode="numeric"
                        maxLength={6}
                        className="h-8 w-32 [appearance:textfield]"
                        placeholder="000000"
                        value={codigoVerificacion}
                        onChange={(e) => setCodigoVerificacion(e.target.value.replace(/\D/g, ''))}
                      />
                      <Button type="button" size="sm" disabled={verificandoCodigo || codigoVerificacion.length !== 6} onClick={() => void validarCodigo()}>
                        Validar
                      </Button>
                      <Button type="button" size="sm" variant="outline" disabled={verificandoCodigo} onClick={() => void solicitarCodigo()}>
                        Reenviar
                      </Button>
                      <Button type="button" size="sm" variant="ghost" disabled={submitting} onClick={() => onOpenChange(false)}>
                        Cancelar
                      </Button>
                    </div>
                  ) : (
                    <Button type="button" size="sm" disabled={verificandoCodigo} onClick={() => void solicitarCodigo()}>
                      Enviar código
                    </Button>
                  )}
                </div>
              ) : null}
              {terceroEncontrado && !bloqueadoPorPerfilCliente ? (
                <p className="text-xs text-success">Tercero encontrado. Datos autocompletados.</p>
              ) : null}
              {bloqueadoPorPerfilCliente ? (
                <p className="text-xs font-medium text-primary">
                  Este documento tiene perfil de cliente. Nombre, correo y teléfono se toman del perfil;
                  aquí puedes actualizar la dirección y la ciudad del pedido.
                </p>
              ) : null}
            </div>
            {draft.tipoPersona === 'NATURAL' ? (
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="factura-nombre-completo">Nombre completo</Label>
                <Input
                  id="factura-nombre-completo"
                  required
                  readOnly={bloqueadoPorPerfilCliente}
                  value={draft.nombreCompleto}
                  onChange={(e) => setField('nombreCompleto', e.target.value)}
                />
              </div>
            ) : (
              <>
                <div className="space-y-2">
                  <Label htmlFor="factura-dv">Digito de verificacion</Label>
                  <Input id="factura-dv" required maxLength={1} pattern="[0-9]" value={draft.dv} onChange={(e) => setField('dv', e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="factura-razon-social">Razon social</Label>
                  <Input id="factura-razon-social" required value={draft.razonSocial} onChange={(e) => setField('razonSocial', e.target.value)} />
                </div>
              </>
            )}
            <div className="space-y-2">
              <Label htmlFor="factura-email">Correo electronico</Label>
              <Input
                id="factura-email"
                required
                type="email"
                readOnly={bloqueadoPorPerfilCliente}
                value={draft.email}
                onChange={(e) => setField('email', e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="factura-telefono">Telefono</Label>
              <Input
                id="factura-telefono"
                required
                type="tel"
                readOnly={bloqueadoPorPerfilCliente}
                value={draft.telefono}
                onChange={(e) => setField('telefono', e.target.value)}
              />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label htmlFor="factura-direccion">Dirección / nomenclatura</Label>
              <Input id="factura-direccion" required value={draft.direccion} onChange={(e) => setField('direccion', e.target.value)} />
              {bloqueadoPorPerfilCliente ? (
                <p className="text-xs text-muted-foreground">
                  Al continuar, esta dirección se sincronizará con tu Perfil Cliente y el tercero de facturación.
                </p>
              ) : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="factura-departamento">Departamento</Label>
              <Select
                value={draft.departamentoId}
                onValueChange={(value) => {
                  const departamento = catalogos.departamentos.find((item) => item.departamentoId === value);
                  setDraft((current) => ({ ...current, departamentoId: value, departamento: departamento?.nombre || '', ciudadId: '', ciudad: '' }));
                }}
                disabled={loadingCatalogos}
              >
                <SelectTrigger id="factura-departamento"><SelectValue placeholder="Selecciona departamento" /></SelectTrigger>
                <SelectContent>
                  {catalogos.departamentos.map((item) => (
                    <SelectItem key={item.departamentoId} value={item.departamentoId}>{item.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="factura-ciudad">Ciudad</Label>
              <Select
                value={draft.ciudadId}
                onValueChange={(value) => {
                  const ciudad = ciudadesDisponibles.find((item) => item.ciudadId === value);
                  setDraft((current) => ({ ...current, ciudadId: value, ciudad: ciudad?.nombre || '' }));
                }}
                disabled={!draft.departamentoId || loadingCatalogos}
              >
                <SelectTrigger id="factura-ciudad"><SelectValue placeholder={draft.departamentoId ? 'Selecciona ciudad' : 'Primero el departamento'} /></SelectTrigger>
                <SelectContent>
                  {ciudadesDisponibles.map((item) => (
                    <SelectItem key={item.ciudadId} value={item.ciudadId}>{item.nombre}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {catalogosError || formError ? <p className="text-sm text-destructive">{catalogosError || formError}</p> : null}

          <DialogFooter className="sticky bottom-0 z-10 flex-col gap-2 border-t bg-background py-3 sm:flex-row">
            <Button className="min-h-11 w-full sm:w-auto" type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              Cancelar
            </Button>
            <Button className="min-h-11 w-full sm:w-auto" type="submit" disabled={submitting || loadingCatalogos || Boolean(catalogosError)}>
              {submitting ? 'Guardando...' : 'Continuar al pago'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
