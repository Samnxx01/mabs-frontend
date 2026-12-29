/**
 * Turno de la pantalla «POS electrónico»: cajas, turno abierto del cajero, apertura y cierre. Reutiliza los endpoints
 * del POS de mostrador (`posService`): el tiquete POS comparte turno y caja con la venta POS, así el cierre concilia.
 * Se recarga con el evento de inventario del scope `pos` (sin consultas periódicas).
 * EN: Shift state of the POS electronic screen (reuses the POS shift endpoints).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useInventarioRealtime } from '@/app/hooks/inventario/useInventarioRealtime';
import { posService, type PosCaja, type PosTurno } from '@/app/services/posService';
import { efectivoEsperadoPos } from '@/app/services/pos/cobroPos';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';

export function useTurnoPosElectronico() {
  const [cargando, setCargando] = useState(true);
  const [cajas, setCajas] = useState<PosCaja[]>([]);
  const [turno, setTurno] = useState<PosTurno | null>(null);
  const [apertura, setApertura] = useState({ cajaId: '', base: '0' });
  const [cierre, setCierre] = useState({ abierto: false, contado: '', observacion: '' });
  const [ocupado, setOcupado] = useState(false);

  const leer = useCallback((): Promise<void> => Promise.all([posService.listarCajas(), posService.miTurno()])
    .then(([cs, t]) => { setCajas(cs); setTurno(t); })
    .catch((e: unknown) => { toast.error(extractApiErrorMessage(e)); })
    .finally(() => setCargando(false)), []);

  useEffect(() => { void leer(); }, [leer]);
  useInventarioRealtime((evento) => {
    if (evento?.scopes?.includes('pos')) return leer();
  });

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

  const abrirTurno = useCallback(async () => {
    if (ocupado || !apertura.cajaId) return;
    setOcupado(true);
    try {
      setTurno(await posService.abrirTurno({ cajaId: apertura.cajaId, baseEfectivo: Number(apertura.base) || 0 }));
      toast.success('Turno abierto');
    } catch (e) {
      toast.error(extractApiErrorMessage(e));
    } finally {
      setOcupado(false);
    }
  }, [apertura, ocupado]);

  const abrirCierre = useCallback(() => {
    setCierre({ abierto: true, contado: turno?.saldoOculto ? '' : String(efectivoEsperado), observacion: '' });
  }, [turno, efectivoEsperado]);

  const cerrarTurno = useCallback(async () => {
    if (!turno || ocupado || cierre.contado === '') return;
    setOcupado(true);
    try {
      const t = await posService.cerrarTurno(turno._id, { efectivoContado: Number(cierre.contado) || 0, observacion: cierre.observacion.trim() || undefined });
      toast.success(t.saldoOculto ? 'Turno cerrado.' : `Turno cerrado. Diferencia: $ ${Number(t.cierre?.diferencia ?? 0).toLocaleString('es-CO')}`);
      setCierre({ abierto: false, contado: '', observacion: '' });
      setTurno(null);
      setCargando(true);
      await leer();
    } catch (e) {
      toast.error(extractApiErrorMessage(e));
    } finally {
      setOcupado(false);
    }
  }, [turno, ocupado, cierre, leer]);

  return {
    cargando, cajasLibres, turno, cajaDelTurno, efectivoEsperado, apertura, setApertura, abrirTurno,
    cierre, setCierre, abrirCierre, cerrarTurno, ocupado, refrescarTurno,
  };
}
