import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Loader2, Lock, Minus, Plus, ScanLine, Trash2, Unlock, Receipt } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  posService,
  nuevaIdempotencyKey,
  type PosCaja,
  type PosMedioPago,
  type PosPagoInput,
  type PosTurno,
  type PosVenta,
} from '@/app/services/posService';

const MEDIOS: PosMedioPago[] = ['EFECTIVO', 'TARJETA', 'TRANSFERENCIA', 'OTRO'];
const SELECT_CLS = 'h-9 rounded-md border border-input bg-background px-2 text-sm';

const cop = (n: number | null | undefined): string =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Number(n ?? 0));

const errMsg = (e: unknown, fallback: string): string => (e instanceof Error && e.message ? e.message : fallback);

interface Linea {
  sku: string;
  nombre: string;
  cantidad: number;
  precioUnitario: number;
  stockDisponible: number;
}

export default function PosMostrador() {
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
  const [ventas, setVentas] = useState<PosVenta[]>([]);

  const [cierreOpen, setCierreOpen] = useState(false);
  const [contado, setContado] = useState('');
  const [cerrando, setCerrando] = useState(false);

  const scanRef = useRef<HTMLInputElement>(null);
  // Una clave por intento de cobro: se reutiliza en reintentos y se renueva si cambia el contenido.
  const [idemKey, setIdemKey] = useState(nuevaIdempotencyKey);

  const cajaDelTurno = useMemo(() => cajas.find((c) => c._id === turno?.cajaId) ?? null, [cajas, turno]);
  const total = useMemo(() => lineas.reduce((a, l) => a + l.cantidad * l.precioUnitario, 0), [lineas]);
  const recibido = useMemo(() => pagos.reduce((a, p) => a + (Number(p.valor) || 0), 0), [pagos]);
  const efectivoEsperado = (turno?.apertura.baseEfectivo ?? 0) + (turno?.totales.efectivo ?? 0);

  useEffect(() => { setIdemKey(nuevaIdempotencyKey()); }, [lineas, pagos]);

  const refrescarTurno = useCallback(async (id: string) => {
    const [t, v] = await Promise.all([posService.obtenerTurno(id), posService.listarVentas(id)]);
    setTurno(t);
    setVentas(v);
  }, []);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const [cs, t] = await Promise.all([posService.listarCajas(), posService.miTurno()]);
      setCajas(cs);
      setTurno(t);
      if (t) setVentas(await posService.listarVentas(t._id));
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo cargar el POS'));
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => { void cargar(); }, [cargar]);

  const abrirTurno = async () => {
    try {
      const t = await posService.abrirTurno({ cajaId: cajaSel, baseEfectivo: Number(base) || 0 });
      setTurno(t);
      setVentas([]);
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
      const t = await posService.cerrarTurno(turno._id, { efectivoContado: Number(contado) || 0 });
      toast.success(`Turno cerrado. Diferencia: ${cop(t.cierre?.diferencia)}`);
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

  if (cargando) {
    return <div className="flex items-center gap-2 p-6 text-sm"><Loader2 className="h-4 w-4 animate-spin" /> Cargando POS…</div>;
  }

  // ── Sin turno: apertura ────────────────────────────────────────────────────
  if (!turno) {
    const libres = cajas.filter((c) => c.estado === 'ACTIVA' && !c.turnoActualId);
    return (
      <Card className="mx-auto mt-6 max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Unlock className="h-5 w-5" /> Abrir turno</CardTitle>
          <CardDescription>Selecciona la caja e indica la base de efectivo.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="pos-caja">Caja</Label>
            <select id="pos-caja" className={`${SELECT_CLS} w-full`} value={cajaSel} onChange={(e) => setCajaSel(e.target.value)}>
              <option value="">Selecciona…</option>
              {libres.map((c) => <option key={c._id} value={c._id}>{c.codigo} — {c.nombre} ({c.bodega})</option>)}
            </select>
            {libres.length === 0 && <p className="text-xs text-muted-foreground">No hay cajas libres. Crea una caja o cierra el turno que la ocupa.</p>}
          </div>
          <div className="space-y-1">
            <Label htmlFor="pos-base">Base de efectivo</Label>
            <Input id="pos-base" type="number" min={0} value={base} onChange={(e) => setBase(e.target.value)} />
          </div>
          <Button className="w-full" disabled={!cajaSel} onClick={abrirTurno}>Abrir turno</Button>
        </CardContent>
      </Card>
    );
  }

  // ── Turno abierto: mostrador ───────────────────────────────────────────────
  return (
    <div className="space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge>Turno abierto</Badge>
          <span className="text-sm">{cajaDelTurno ? `${cajaDelTurno.codigo} — ${cajaDelTurno.bodega}` : ''}</span>
          <span className="text-sm text-muted-foreground">
            {turno.totales.cantidadVentas} ventas · {cop(turno.totales.ventas)}
          </span>
        </div>
        <Button variant="outline" onClick={() => { setContado(String(efectivoEsperado)); setCierreOpen(true); }}>
          <Lock className="mr-2 h-4 w-4" /> Cerrar turno
        </Button>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base"><ScanLine className="h-4 w-4" /> Venta</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Input
                ref={scanRef}
                autoFocus
                placeholder="Escanea código de barras o digita SKU y Enter"
                value={scan}
                onChange={(e) => setScan(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') void agregarProducto(); }}
              />
              <Button onClick={agregarProducto} disabled={buscando || !scan.trim()}>
                {buscando ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Agregar'}
              </Button>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Producto</TableHead>
                  <TableHead className="w-36">Cant.</TableHead>
                  <TableHead className="w-32">Precio</TableHead>
                  <TableHead className="w-28 text-right">Subtotal</TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {lineas.length === 0 && (
                  <TableRow><TableCell colSpan={5} className="text-center text-muted-foreground">Sin productos</TableCell></TableRow>
                )}
                {lineas.map((l) => (
                  <TableRow key={l.sku}>
                    <TableCell>
                      <div className="font-medium">{l.nombre}</div>
                      <div className="text-xs text-muted-foreground">{l.sku} · stock {l.stockDisponible}</div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => cambiarLinea(l.sku, { cantidad: Math.max(1, l.cantidad - 1) })}><Minus className="h-3 w-3" /></Button>
                        <Input className="h-7 w-14 px-1 text-center" type="number" min={1} value={l.cantidad}
                          onChange={(e) => cambiarLinea(l.sku, { cantidad: Math.max(1, Number(e.target.value) || 1) })} />
                        <Button size="icon" variant="outline" className="h-7 w-7" onClick={() => cambiarLinea(l.sku, { cantidad: l.cantidad + 1 })}><Plus className="h-3 w-3" /></Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Input className="h-7" type="number" min={0} value={l.precioUnitario}
                        onChange={(e) => cambiarLinea(l.sku, { precioUnitario: Math.max(0, Number(e.target.value) || 0) })} />
                    </TableCell>
                    <TableCell className="text-right">{cop(l.cantidad * l.precioUnitario)}</TableCell>
                    <TableCell>
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setLineas((p) => p.filter((x) => x.sku !== l.sku))}><Trash2 className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Cobro</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex justify-between text-lg font-semibold"><span>Total</span><span>{cop(total)}</span></div>
            <p className="text-xs text-muted-foreground">Los impuestos se calculan al facturar; el total final lo confirma la factura.</p>
            {pagos.map((p, i) => (
              <div key={i} className="flex gap-2">
                <select className={SELECT_CLS} value={p.medio}
                  onChange={(e) => setPagos((prev) => prev.map((x, j) => (j === i ? { ...x, medio: e.target.value as PosMedioPago } : x)))}>
                  {MEDIOS.map((m) => <option key={m} value={m}>{m}</option>)}
                </select>
                <Input type="number" min={0} value={p.valor || ''} placeholder="Valor"
                  onChange={(e) => setPagos((prev) => prev.map((x, j) => (j === i ? { ...x, valor: Number(e.target.value) || 0 } : x)))} />
                {pagos.length > 1 && (
                  <Button size="icon" variant="ghost" onClick={() => setPagos((prev) => prev.filter((_, j) => j !== i))}><Trash2 className="h-4 w-4" /></Button>
                )}
              </div>
            ))}
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setPagos((p) => [...p, { medio: 'TARJETA', valor: 0 }])}>+ Medio de pago</Button>
              <Button variant="outline" size="sm" onClick={() => setPagos([{ medio: 'EFECTIVO', valor: total }])}>Efectivo exacto</Button>
            </div>
            <div className="flex justify-between text-sm"><span>Recibido</span><span>{cop(recibido)}</span></div>
            <div className="flex justify-between text-sm"><span>Cambio</span><span>{cop(Math.max(0, recibido - total))}</span></div>
            <Button className="w-full" disabled={cobrando || lineas.length === 0 || recibido < total} onClick={cobrar}>
              {cobrando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Receipt className="mr-2 h-4 w-4" />} Cobrar
            </Button>
            {ultima && (
              <div className="rounded-md border p-2 text-xs">
                <div className="font-medium">Factura {ultima.venta.invoiceNumber} {ultima.duplicada && <Badge variant="outline">reintento</Badge>}</div>
                <div className="break-all text-muted-foreground">CUFE: {ultima.venta.cufe}</div>
                <div>Total {cop(ultima.venta.total)} · Cambio {cop(ultima.venta.cambio)}</div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Ventas del turno</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow><TableHead>#</TableHead><TableHead>Factura</TableHead><TableHead>Hora</TableHead><TableHead className="text-right">Total</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {ventas.length === 0 && <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground">Sin ventas</TableCell></TableRow>}
              {ventas.map((v) => (
                <TableRow key={v._id}>
                  <TableCell>{v.consecutivo}</TableCell>
                  <TableCell>{v.invoiceNumber}</TableCell>
                  <TableCell>{new Date(v.createdAt).toLocaleTimeString('es-CO')}</TableCell>
                  <TableCell className="text-right">{cop(v.total)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={cierreOpen} onOpenChange={setCierreOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Cerrar turno</DialogTitle></DialogHeader>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span>Base</span><span>{cop(turno.apertura.baseEfectivo)}</span></div>
            <div className="flex justify-between"><span>Efectivo neto de ventas</span><span>{cop(turno.totales.efectivo)}</span></div>
            <div className="flex justify-between font-medium"><span>Efectivo esperado</span><span>{cop(efectivoEsperado)}</span></div>
            <div className="space-y-1">
              <Label htmlFor="pos-contado">Efectivo contado</Label>
              <Input id="pos-contado" type="number" min={0} value={contado} onChange={(e) => setContado(e.target.value)} />
            </div>
            <div className="flex justify-between">
              <span>Diferencia</span>
              <span className={(Number(contado) || 0) - efectivoEsperado !== 0 ? 'font-semibold text-destructive' : ''}>
                {cop((Number(contado) || 0) - efectivoEsperado)}
              </span>
            </div>
            <Button className="w-full" onClick={cerrarTurno} disabled={cerrando || contado === ''}>
              {cerrando && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Confirmar cierre
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
