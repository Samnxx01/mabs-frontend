import { apiFetch } from '@/app/services/api';

export interface DistribucionConciliacion {
    generacion: number; usuarioDestino: string; beneficiarioCorreo?: string | null; porcentaje: number; montoGanado: number; existente: boolean;
}
export interface FilaConciliacion {
    referencia: string; correo?: string; moneda?: string; accion: string; detalle: string; distribucion?: DistribucionConciliacion[];
    flujo?: Array<{ paso: string; estado: string }>;
    procesable?: boolean;
}
export const revisarConciliacionComisiones = async (): Promise<{ filas: FilaConciliacion[]; hayMas?: boolean }> => {
    const respuesta = await apiFetch('/api/membresia/seguridad/referidos/conciliacion-comisiones', { method: 'GET' });
    return respuesta.data;
};
export const procesarConciliacionComisiones = async (referencias: string[]): Promise<{ filas: FilaConciliacion[] }> => {
    const respuesta = await apiFetch('/api/membresia/seguridad/referidos/conciliacion-comisiones', {
        method: 'POST', body: JSON.stringify({ referencias }),
    });
    return respuesta.data;
};
