/** @module Formulario de movimiento de inventario y los motivos (causales) que ofrece. */
import { useState } from "react";
import { MovimientoForm, movimientoInicial, resolverMotivoPorTipo } from "@/app/services/inventario/inventarioFormulariosService";
import inventarioService, { type InventarioMotivoMovimiento } from "@/app/services/inventarioService";

/** Los motivos salen de las causales de ajuste activas; al cambiarlos se corrige el motivo elegido. */
export function useMovimientoFormularioPantalla() {
    const [movimientoForm, setMovimientoForm] = useState<MovimientoForm>(movimientoInicial);
    const [motivosMovimiento, setMotivosMovimiento] = useState<InventarioMotivoMovimiento[]>([]);
    const [causalMotivoModalOpen, setCausalMotivoModalOpen] = useState(false);
    const [estadosMovimientoModalOpen, setEstadosMovimientoModalOpen] = useState(false);
    const aplicarMotivosDesdeCausales = (causales: Awaited<ReturnType<typeof inventarioService.listarCausalesAjuste>>): void => {
        const motivosDesdeCausales = (causales || []).filter((c) => c.estado !== false).map((c) => ({
            codigo: c.codigo,
            nombre: c.nombre,
            descripcion: c.descripcion,
            tipoMovimientoId: c.tipoMovimientoId,
            tipoMovimiento: c.tipoMovimiento,
            tipoMovimientoReferenciaId: c.tipoMovimientoReferenciaId,
        }));
        setMotivosMovimiento(motivosDesdeCausales);
        const codigosValidos = new Set(motivosDesdeCausales.map((m) => m.codigo));
        setMovimientoForm((prev) => {
            const motivoRelacionado = resolverMotivoPorTipo(motivosDesdeCausales, prev.tipoMovimientoConfigId);
            if (motivoRelacionado === prev.motivo)
                return prev;
            if (motivoRelacionado)
                return { ...prev, motivo: motivoRelacionado, motivoPersonalizado: '' };
            if (!prev.motivo || codigosValidos.has(prev.motivo))
                return prev;
            return { ...prev, motivo: '', motivoPersonalizado: '' };
        });
    };
    const recargarMotivosMovimiento = async (): Promise<void> => {
        const causales = await inventarioService.listarCausalesAjuste();
        aplicarMotivosDesdeCausales(causales);
    };
    const abrirModalCausalesMotivo = (): void => {
        setCausalMotivoModalOpen(true);
    };
    return {
        movimientoForm,
        setMovimientoForm,
        motivosMovimiento,
        causalMotivoModalOpen,
        setCausalMotivoModalOpen,
        estadosMovimientoModalOpen,
        setEstadosMovimientoModalOpen,
        aplicarMotivosDesdeCausales,
        recargarMotivosMovimiento,
        abrirModalCausalesMotivo,
    };
}
