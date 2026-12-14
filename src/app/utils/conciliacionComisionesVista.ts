import type { FilaConciliacion } from '@/app/services/admin/conciliacionComisionesService';

const ESTADOS: Record<string, string> = {
    COMPLETADO: 'Completado', REGISTRO_COMPLETADO: 'Cuenta ya registrada', BLOQUEADO: 'Bloqueado: ver motivo', PENDIENTE: 'Pendiente',
};
export function presentarFilaConciliacion(fila: FilaConciliacion, seleccionadas: string[], ocupado: boolean) {
    const seleccionada = seleccionadas.includes(fila.referencia);
    const dinero = new Intl.NumberFormat('es-CO', { style: 'currency', currency: fila.moneda || 'COP' });
    return { ...fila, seleccionada,
        deshabilitada: !fila.procesable || ocupado || (seleccionadas.length >= 20 && !seleccionada),
        pasos: (fila.flujo || []).map((paso, indice) => ({ ...paso, numero: indice + 1,
            bloqueado: paso.estado === 'BLOQUEADO', etiqueta: ESTADOS[paso.estado] || paso.estado })),
        reparto: (fila.distribucion || []).map(item => ({
            clave: `${item.usuarioDestino}-${item.generacion}`,
            texto: `Nivel ${item.generacion} · Beneficiario ${item.beneficiarioCorreo || item.usuarioDestino} · ${item.porcentaje * 100}% · ${dinero.format(item.montoGanado)} · ${item.existente ? 'Ya existe' : 'Faltante'}`,
        })),
    };
}
