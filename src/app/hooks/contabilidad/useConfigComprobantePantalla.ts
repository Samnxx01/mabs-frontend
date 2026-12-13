import type { ChangeEvent } from 'react';
import { useAsientosContables } from './useAsientosContables';
import { useConfigComprobante } from './useConfigComprobante';
import { money } from '@/app/services/contabilidad/comprobantePresentacion';

/** Contenedor de aplicación del visor existente: concentra composición, derivados y adaptación de formularios. */
export function useConfigComprobantePantalla() {
  const asientos = useAsientosContables();
  const comprobantes = useConfigComprobante(asientos.periodo);
  return { ...comprobantes, asientos, rows: comprobantes.rows.map((row) => { const neto = Number(row.valorEntrada || 0) - Number(row.valorSalida || 0); return { ...row, netoTexto: money(neto), netoPositivo: neto >= 0 }; }),
    tiposDoc: comprobantes.tiposDoc.filter((t) => t.activo), puedeGuardar: !comprobantes.saving && Boolean(comprobantes.form.sku && comprobantes.form.bodega),
    actualizar: () => { void comprobantes.cargarComprobantes(); void asientos.cargar(); },
    abrirConfig: () => comprobantes.setConfigOpen(true), abrirModal: () => comprobantes.setModalOpen(true), cerrarModal: () => comprobantes.setModalOpen(false),
    cambiarSku: (value: string) => comprobantes.setForm((prev) => ({ ...prev, sku: value })),
    cambiarBodega: (value: string) => comprobantes.setForm((prev) => ({ ...prev, bodega: value })),
    cambiarDireccion: (value: string) => { if (value === 'IN' || value === 'OUT') comprobantes.setForm((prev) => ({ ...prev, direction: value })); },
    cambiarCantidad: (event: ChangeEvent<HTMLInputElement>) => comprobantes.setForm((prev) => ({ ...prev, quantity: Number(event.target.value) })),
    cambiarCosto: (event: ChangeEvent<HTMLInputElement>) => comprobantes.setForm((prev) => ({ ...prev, unitCost: Number(event.target.value) })),
    cambiarFecha: (event: ChangeEvent<HTMLInputElement>) => comprobantes.setForm((prev) => ({ ...prev, referenceDocument: { ...prev.referenceDocument, issuedAt: event.target.value } })),
    cambiarMotivo: (event: ChangeEvent<HTMLTextAreaElement>) => comprobantes.setForm((prev) => ({ ...prev, reason: event.target.value })),
  };
}
export type ModeloComprobantePantalla = ReturnType<typeof useConfigComprobantePantalla>;
