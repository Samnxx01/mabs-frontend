/** Tipos de la respuesta de GET /api/membresia/seguridad/listar/membresia (movidos tal cual desde KPIUsuarioMembresia). */
export interface UsuarioId {
    _id: string;
    correo: string;
    rol?: { rol: string };
    estado?: boolean;
}

export interface MembresiaItem {
    _id: string;
    usuarioId: UsuarioId | null;
    valorMembresia: string;
    referido: string | null;
    referenciaPersonalizada: string;
    estadoMembresia: boolean;
}

export interface MembresiasSinReferidoItem {
    membresia: MembresiaItem;
    padreReferidor: string | null;
}

export interface RawData {
    totalGlobal: number;
    global: MembresiaItem[];
    gruposPorReferidor: Record<string, unknown>;
    membresiasSinReferido: MembresiasSinReferidoItem[];
    chartData: {
        labels: string[];
        datasets: { label: string; data: number[] }[];
    };
}
