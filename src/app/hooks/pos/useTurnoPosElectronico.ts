/**
 * Turno de la pantalla «POS electrónico»: cajas, turno abierto del cajero, apertura y cierre. Reutiliza los endpoints
 * del POS de mostrador (`posService`): el tiquete POS comparte turno y caja con la venta POS, así el cierre concilia.
 * Se recarga con el evento de inventario del scope `pos` (sin consultas periódicas).
 * EN: Shift state of the POS electronic screen (reuses the POS shift endpoints).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useInventarioRealtime } from '@/app/hooks/inventario/useInventarioRealtime';
import { posService, type PosCaja, type PosTurno } from '@/app/services/posService';
import { efectivoEsperadoPos } from '@/app/services/pos/cobroPos';
import { baseSugerida, textoReglaApertura, type ReglaAperturaPos } from '@/app/services/pos/reglaAperturaPos';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';
import type { AutorizacionPinPos } from '@/app/services/posService';
import type { AutorizacionSupervisorPos, PeticionSupervisor } from './useAutorizacionSupervisorPos';

/**
 * @param supervisor Autorización de supervisor compartida con la venta (la crea la página).
 */
export function useTurnoPosElectronico(supervisor: AutorizacionSupervisorPos) {
  const [cargando, setCargando] = useState(true);
  const [cajas, setCajas] = useState<PosCaja[]>([]);
  const [turno, setTurno] = useState<PosTurno | null>(null);
  const [apertura, setApertura] = useState({ cajaId: '', base: '0' });
  const [cierre, setCierre] = useState({ abierto: false, contado: '', observacion: '' });
  const [ocupado, setOcupado] = useState(false);
  /** Si el servidor exige supervisor, el diálogo compartido pide PIN o link remoto y reintenta la misma operación. */
  const { pedir: pedirSupervisor, cerrar: cerrarSupervisor } = supervisor;
  // Últimas versiones de abrir/cerrar para reintentar desde el diálogo (se actualizan tras cada render, no durante).
  const reintentos = useRef<{ abrir: (a?: AutorizacionPinPos) => Promise<void>; cerrar: (a?: AutorizacionPinPos) => Promise<void> }>({ abrir: async () => {}, cerrar: async () => {} });
  /** Regla consultada y la caja a la que pertenece: si el cajero cambia de caja deja de aplicarse sola. */
  const [reglaConsultada, setReglaConsultada] = useState<{ cajaId: string; regla: ReglaAperturaPos | null; error: string } | null>(null);

  const leer = useCallback((): Promise<void> => Promise.all([posService.listarCajas(), posService.miTurno()])
    .then(([cs, t]) => { setCajas(cs); setTurno(t); })
    .catch((e: unknown) => { toast.error(extractApiErrorMessage(e)); })
    .finally(() => setCargando(false)), []);

  useEffect(() => { void leer(); }, [leer]);
  useInventarioRealtime((evento) => {
    if (evento?.scopes?.includes('pos')) return leer();
  });

  // Al elegir caja se consulta la regla de base que rige para este usuario y se sugiere la base.
  // Se descarta la respuesta si el cajero cambia de caja antes de que llegue.
  useEffect(() => {
    const cajaId = apertura.cajaId;
    if (!cajaId) return undefined;
    let vigente = true;
    posService.reglasApertura(cajaId)
      .then((regla) => {
        if (!vigente) return;
        setReglaConsultada({ cajaId, regla, error: '' });
        setApertura((a) => ({ ...a, base: baseSugerida(regla, a.base) }));
      })
      // Sin la consulta el backend igual valida la base al abrir; se muestra el motivo para poder corregirlo
      // (por ejemplo, 403 si la API no está vinculada a la vista).
      .catch((e: unknown) => { if (vigente) setReglaConsultada({ cajaId, regla: null, error: extractApiErrorMessage(e) }); });
    return () => { vigente = false; };
  }, [apertura.cajaId]);
  const consultaVigente = reglaConsultada?.cajaId === apertura.cajaId ? reglaConsultada : null;
  const reglaApertura = consultaVigente?.regla ?? null;
  const errorReglaApertura = consultaVigente?.error
    ? `No se pudo consultar la regla de base de la política (${consultaVigente.error}). El servidor la valida igual al abrir el turno.`
    : '';
  const textoApertura = textoReglaApertura(reglaApertura);
  const baseBloqueada = reglaApertura?.baseModo === 'FIJA' && reglaApertura.baseFija !== null;

  const cajaDelTurno = useMemo(() => cajas.find((c) => c._id === turno?.cajaId) ?? null, [cajas, turno]);
  const cajasLibres = useMemo(() => cajas.filter((c) => c.estado === 'ACTIVA' && !c.turnoActualId), [cajas]);
  const efectivoEsperado = efectivoEsperadoPos(turno);

  const refrescarTurno = useCallback(async () => {
    if (!turno) return;
    try {
      setTurno(await posService.obtenerTurno(turno._id));
    } catch (e) {
      toast.error(extractApiErrorMessage(e));
    }
  }, [turno]);

  /** Error de una operación del turno: pide la clave si el servidor la exige; si no, lo avisa. */
  const fallo = useCallback((e: unknown, peticion: PeticionSupervisor) => {
    if (!pedirSupervisor(e, peticion)) toast.error(extractApiErrorMessage(e));
  }, [pedirSupervisor]);

  const abrirTurno = useCallback(async (autorizacion?: AutorizacionPinPos) => {
    if (ocupado || !apertura.cajaId) return;
    setOcupado(true);
    try {
      setTurno(await posService.abrirTurno({ cajaId: apertura.cajaId, baseEfectivo: Number(apertura.base) || 0, ...(autorizacion ? { supervisor: autorizacion } : {}) }));
      cerrarSupervisor();
      toast.success('Turno abierto');
    } catch (e) {
      fallo(e, { operacion: 'APERTURA', cajaId: apertura.cajaId, monto: Number(apertura.base) || 0, reintentar: (a) => { void reintentos.current.abrir(a); } });
    } finally {
      setOcupado(false);
    }
  }, [apertura, ocupado, fallo, cerrarSupervisor]);

  const abrirCierre = useCallback(() => {
    setCierre({ abierto: true, contado: turno?.saldoOculto ? '' : String(efectivoEsperado), observacion: '' });
  }, [turno, efectivoEsperado]);

  const cerrarTurno = useCallback(async (autorizacion?: AutorizacionPinPos) => {
    if (!turno || ocupado || cierre.contado === '') return;
    setOcupado(true);
    try {
      const t = await posService.cerrarTurno(turno._id, {
        efectivoContado: Number(cierre.contado) || 0, observacion: cierre.observacion.trim() || undefined, ...(autorizacion ? { supervisor: autorizacion } : {}),
      });
      cerrarSupervisor();
      toast.success(t.saldoOculto ? 'Turno cerrado.' : `Turno cerrado. Diferencia: $ ${Number(t.cierre?.diferencia ?? 0).toLocaleString('es-CO')}`);
      setCierre({ abierto: false, contado: '', observacion: '' });
      setTurno(null);
      setCargando(true);
      await leer();
    } catch (e) {
      fallo(e, { operacion: 'CIERRE', cajaId: turno.cajaId, reintentar: (a) => { void reintentos.current.cerrar(a); } });
    } finally {
      setOcupado(false);
    }
  }, [turno, ocupado, cierre, leer, fallo, cerrarSupervisor]);

  useEffect(() => { reintentos.current = { abrir: abrirTurno, cerrar: cerrarTurno }; });

  return {
    cargando, cajasLibres, turno, cajaDelTurno, efectivoEsperado, apertura, setApertura, abrirTurno, textoApertura, baseBloqueada, errorReglaApertura,
    cierre, setCierre, abrirCierre, cerrarTurno, ocupado, refrescarTurno,
    /** Vuelve a leer cajas y turno (por ejemplo, tras cambiar el envío a la DIAN). */
    recargar: leer,
  };
}
