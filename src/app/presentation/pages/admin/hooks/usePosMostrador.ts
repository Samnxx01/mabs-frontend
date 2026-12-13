import { useListadoPaginado } from '@/app/hooks/useListadoPaginado';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useInventarioRealtime } from '@/app/hooks/inventario/useInventarioRealtime';
import { posService, nuevaIdempotencyKey, type PosCaja, type PosPagoInput, type PosTurno, type PosVenta } from '@/app/services/posService';
import { cop, errMsg, Linea } from './posMostradorTipos';
import { efectivoEsperadoPos, recibidoPos, totalVentaPos } from '@/app/services/pos/cobroPos';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de PosMostrador. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function usePosMostrador() {
  const [cargando, setCargando] = useState(true);

  const [cajas, setCajas] = useState<PosCaja[]>([]);

  const [turno, setTurno] = useState<PosTurno | null>(null);

  const [cajaSel, setCajaSel] = useState('');

  const [base, setBase] = useState('0');


  const [scan, setScan] = useState('');

  const [buscando, setBuscando] = useState(false);

  const [lineas, setLineas] = useState<Linea[]>([]);

  const [pagos, setPagos] = useState<PosPagoInput[]>([{ medio: 'EFECTIVO', valor: 0 }]);

  const [cobrando, setCobrando] = useState(false);

  const [ultima, setUltima] = useState<{ venta: PosVenta; duplicada: boolean } | null>(null);



  const [cierreOpen, setCierreOpen] = useState(false);

  const [contado, setContado] = useState('');

  const [cerrando, setCerrando] = useState(false);

  const [observacion, setObservacion] = useState('');


  const scanRef = useRef<HTMLInputElement>(null);

  // Una clave por intento de cobro: se reutiliza en reintentos y se renueva si cambia el contenido.
  const [idemKey, setIdemKey] = useState(nuevaIdempotencyKey);


  const cajaDelTurno = useMemo(() => cajas.find((c) => c._id === turno?.cajaId) ?? null, [cajas, turno]);

  const total = useMemo(() => totalVentaPos(lineas), [lineas]);

  const recibido = useMemo(() => recibidoPos(pagos), [pagos]);

  const efectivoEsperado = efectivoEsperadoPos(turno);


  // Cambió el contenido del cobro: se renueva la clave durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([lineas, pagos], () => setIdemKey(nuevaIdempotencyKey()), { incluirMontaje: true });


  // Ventas del turno paginadas en el servidor; se vuelven a pedir cuando se refresca el turno (venta, socket) sin cambiar de página.
  const listadoVentas = useListadoPaginado<PosVenta>(
    (page, limit) => posService.listarVentasPaginado(turno?._id ?? '', page, limit),
    { clave: turno?._id ?? '', senal: turno, tamano: 25, activo: Boolean(turno?._id), alFallar: (e) => toast.error(errMsg(e, 'No se pudieron cargar las ventas')) },
  );
  const ventas = listadoVentas.filas;


  const refrescarTurno = useCallback(async (id: string) => {
    setTurno(await posService.obtenerTurno(id));
  }, []);


  /** Lee cajas y turno; quien la invoque decide si marca `cargando` antes. */
  const leer = useCallback((): Promise<void> => Promise.all([posService.listarCajas(), posService.miTurno()])
    .then(([cs, t]) => {
      setCajas(cs);
      setTurno(t);
    })
    .catch((e) => {
      toast.error(errMsg(e, 'No se pudo cargar el POS'));
    })
    .finally(() => { setCargando(false); }), []);


  /** Recarga marcando `cargando` (tiempo real y cierre de turno). */
  const cargar = useCallback((): Promise<void> => {
    setCargando(true);
    return leer();
  }, [leer]);


  useEffect(() => { void leer(); }, [leer]);
  // Tiempo real: ventas/turnos del tenant publican el scope 'pos' (INVENTARIO_INVALIDADO); solo se vuelve a consultar.
  useInventarioRealtime((evento) => {
    if (evento?.scopes?.includes('pos')) return cargar();
  });


  const abrirTurno = async () => {
    try {
      const t = await posService.abrirTurno({ cajaId: cajaSel, baseEfectivo: Number(base) || 0 });
      setTurno(t);
      toast.success('Turno abierto');
      setTimeout(() => scanRef.current?.focus(), 50);
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo abrir el turno'));
    }
  };


  const agregarProducto = async () => {
    const q = scan.trim();
    if (!q || !cajaDelTurno) return;
    setBuscando(true);
    try {
      const p = await posService.buscarProducto(q, cajaDelTurno._id);
      setLineas((prev) => {
        const i = prev.findIndex((l) => l.sku === p.sku);
        if (i >= 0) return prev.map((l, j) => (j === i ? { ...l, cantidad: l.cantidad + 1 } : l));
        return [...prev, {
          sku: p.sku, nombre: p.nombre, cantidad: 1, precioUnitario: p.precio, stockDisponible: p.stockDisponible,
        }];
      });
      if (p.stockDisponible <= 0) toast.warning(`${p.nombre}: sin stock en ${p.bodega}`);
      setScan('');
    } catch (e) {
      toast.error(errMsg(e, 'Producto no encontrado'));
    } finally {
      setBuscando(false);
      scanRef.current?.focus();
    }
  };


  const cambiarLinea = (sku: string, patch: Partial<Linea>) =>
    setLineas((prev) => prev.map((l) => (l.sku === sku ? { ...l, ...patch } : l)));


  const cobrar = async () => {
    if (!turno) return;
    setCobrando(true);
    try {
      const res = await posService.registrarVenta({
        turnoId: turno._id,
        items: lineas.map((l) => ({ sku: l.sku, cantidad: l.cantidad, precioUnitario: l.precioUnitario })),
        pagos: pagos.filter((p) => Number(p.valor) > 0).map((p) => ({ ...p, valor: Number(p.valor) })),
      }, idemKey);
      setUltima(res);
      toast.success(res.duplicada ? 'Venta ya registrada (reintento)' : `Venta ${res.venta.invoiceNumber} registrada`);
      setLineas([]);
      setPagos([{ medio: 'EFECTIVO', valor: 0 }]);
      await refrescarTurno(turno._id);
    } catch (e) {
      // La clave se conserva: si fue un corte de red, reintentar no duplica la venta.
      toast.error(errMsg(e, 'No se pudo registrar la venta'));
    } finally {
      setCobrando(false);
      scanRef.current?.focus();
    }
  };


  const cerrarTurno = async () => {
    if (!turno) return;
    setCerrando(true);
    try {
      const t = await posService.cerrarTurno(turno._id, { efectivoContado: Number(contado) || 0, observacion: observacion.trim() || undefined });
      toast.success(t.saldoOculto ? 'Turno cerrado.' : `Turno cerrado. Diferencia: ${cop(t.cierre?.diferencia)}`);
      setObservacion('');
      setCierreOpen(false);
      setTurno(null);
      setLineas([]);
      setUltima(null);
      await cargar();
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo cerrar el turno'));
    } finally {
      setCerrando(false);
    }
  };

  return {
    scanRef,
    cajaDelTurno,
    total,
    recibido,
    efectivoEsperado,
    abrirTurno,
    agregarProducto,
    cambiarLinea,
    cobrar,
    cerrarTurno,
    cargando,
    cajas,
    turno,
    cajaSel,
    setCajaSel,
    base,
    setBase,
    scan,
    setScan,
    buscando,
    lineas,
    setLineas,
    pagos,
    setPagos,
    cobrando,
    ultima,
    ventas,
    paginacionVentas: listadoVentas.controles,
    cierreOpen,
    setCierreOpen,
    contado,
    setContado,
    observacion,
    setObservacion,
    abrirCierre: () => { setContado(turno?.saldoOculto ? '' : String(efectivoEsperado)); setCierreOpen(true); },
    cerrando,
  };
}
