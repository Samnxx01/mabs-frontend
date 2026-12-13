import type { AsientoContable, AsientosPage, VisorContable } from '@/app/services/inventarioService';
import { etiqueta } from './asientosPresentacion';
import { money, qty, formatDate, textoUsuarioComprobante } from './comprobantePresentacion';
import { totalesDelPeriodo } from './totalesVisorService';

/** Calcula un modelo de presentación; ninguna tabla/modal necesita sumar partidas o interpretar el balance. */
export function presentarAsientoContable(asiento: AsientoContable) {
  const lineas = asiento.lineas || [];
  const debito = lineas.reduce((s, l) => s + l.debito, 0); const credito = lineas.reduce((s, l) => s + l.credito, 0);
  const diferenciaCentavos = Math.round(debito * 100) - Math.round(credito * 100);
  const secuencias = (asiento.secuencias || []).map((s, i) => ({ key: `${s.tipo}-${s.numero}-${i}`, titulo: etiqueta(s.tipo), valor: s.numero, mono: true }));
  const principales = asiento.producto ? [{ titulo: 'Producto', valor: `${asiento.producto.nombre || '—'} ${asiento.producto.sku || ''}`.trim() }, { titulo: 'Bodega afectada', valor: asiento.bodega || '—' }, { titulo: 'Cantidad × costo unitario', valor: `${qty(asiento.cantidad || 0)} × ${money(asiento.costoUnitario || 0)}` }] : [{ titulo: 'Origen', valor: etiqueta(asiento.origen) }];
  return { id: asiento.id, fecha: formatDate(asiento.fecha), tipo: etiqueta(asiento.tipo), origen: etiqueta(asiento.origen), secuencias,
    productoNombre: asiento.producto?.nombre || '—', productoSku: asiento.producto?.sku || '', bodega: `Bodega: ${asiento.bodega || '—'}`,
    cantidad: `${asiento.direccion === 'IN' ? '+' : '−'}${qty(asiento.cantidad || 0)}`, debito: money(debito), credito: money(credito),
    lineas: lineas.map((l, i) => ({ key: `${l.concepto}-${i}`, concepto: `${etiqueta(l.concepto)}${l.bodega ? ` · ${l.bodega}` : ''}`, cuenta: l.cuenta || 'Por parametrizar', debito: l.debito ? money(l.debito) : '—', credito: l.credito ? money(l.credito) : '—' })),
    titulo: `Asiento contable · ${etiqueta(asiento.tipo)}`, descripcion: `${formatDate(asiento.fecha)}${asiento.esReversa ? ' · Contra-asiento' : ''}`,
    datos: [...secuencias, ...principales], cuadrado: lineas.length > 0 && diferenciaCentavos === 0,
    balance: !lineas.length ? 'No hay partidas disponibles para comprobar el balance.' : diferenciaCentavos === 0 ? 'Asiento cuadrado: el total débito es igual al total crédito.' : `Asiento descuadrado: diferencia de ${money(Math.abs(diferenciaCentavos) / 100)}.`,
    auditoria: [{ titulo: 'Motivo', valor: asiento.motivo || '—' }, { titulo: 'Ejecutado por', valor: textoUsuarioComprobante(asiento.usuario ? { nombre: asiento.usuario.nombre || undefined, correo: asiento.usuario.correo } : null) }, { titulo: 'Origen de la petición', valor: asiento.ip || '—' }, { titulo: 'Hash', valor: asiento.hash || '—', mono: true }, { titulo: 'Hash anterior', valor: asiento.hashAnterior || 'Primer eslabón', mono: true }] };
}
/** Prepara totales/pendientes/dimensiones para la vista existente; el historial no se reinterpreta con cuentas nuevas. */
export function presentarPeriodoAsientos(pagina: AsientosPage, visor: VisorContable, vista: string) {
  const segura = { ...pagina, resumen: pagina.resumen || { totalAsientos: 0 }, pendientes: pagina.pendientes || [] };
  return { esInventario: vista === 'asientos', columnas: vista === 'asientos' ? 8 : 7,
    totales: totalesDelPeriodo(visor.totales || [], vista === 'ingresos' ? 'ingresos' : 'asientos', segura),
    pendientes: segura.pendientes.map((p) => ({ id: p.id, texto: `${etiqueta(p.estado)} · ${etiqueta(p.origen)} ${p.documento || ''} · ${money(p.total)} · ${formatDate(p.fecha)}`, motivo: p.motivo })),
    bodegas: (segura.resumen.porBodega || []).map((b) => ({ key: b.bodega || 'sin-bodega', bodega: b.bodega || 'Sin bodega (registros anteriores)', entradas: qty(b.cantidadEntrada), valorEntradas: money(b.valorEntrada), salidas: qty(b.cantidadSalida), valorSalidas: money(b.valorSalida) })),
    filas: pagina.data.map(presentarAsientoContable) };
}
export type AsientoVista = ReturnType<typeof presentarAsientoContable>;
export type BodegaVista = ReturnType<typeof presentarPeriodoAsientos>['bodegas'][number];
