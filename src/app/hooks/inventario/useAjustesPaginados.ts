/**
 * Paginación (page/limit) de la lista de ajustes de inventario.
 * `cargar(estado)` devuelve las filas de la página actual y actualiza total y pendientes; conserva la página al refrescar
 * (socket, aprobar/rechazar) y solo vuelve a la 1 cuando cambia el filtro de estado. Si la página queda fuera de rango
 * (se vaciaron filas), retrocede a la última disponible. Una carga superada por otra posterior entrega las filas de la
 * posterior, para que quien la pidió no pinte datos de un filtro o página anterior.
 * EN: Page/limit state for inventory adjustments; keeps the page on refresh, resets only when the filter changes.
 */
import { useCallback, useRef, useState } from 'react';
import inventarioService, { type AjusteInventario, type EstadoAjuste } from '@/app/services/inventarioService';

export function useAjustesPaginados() {
    const actual = useRef<{ pagina: number; tamano: number; estado: EstadoAjuste | '' }>({ pagina: 1, tamano: 25, estado: '' });
    const turno = useRef(0);
    const ultima = useRef<Promise<AjusteInventario[]> | null>(null);
    const [pagina, setPagina] = useState(1);
    const [tamano, setTamano] = useState(25);
    const [total, setTotal] = useState(0);
    const [pendientes, setPendientes] = useState(0);
    const [cargando, setCargando] = useState(false);

    const cargar = useCallback((estado: EstadoAjuste | '', paginaPedida?: number, tamanoPedido?: number): Promise<AjusteInventario[]> => {
        const limit = tamanoPedido ?? actual.current.tamano;
        let page = paginaPedida ?? (estado !== actual.current.estado ? 1 : actual.current.pagina);
        actual.current = { pagina: page, tamano: limit, estado };
        const miTurno = ++turno.current;
        setCargando(true);
        const peticion = (async (): Promise<AjusteInventario[]> => {
            try {
                let respuesta = await inventarioService.listarAjustesPaginado({ estado, page, limit });
                if (!respuesta.data.length && respuesta.total > 0 && page > 1) {
                    page = Math.ceil(respuesta.total / limit);
                    respuesta = await inventarioService.listarAjustesPaginado({ estado, page, limit });
                }
                if (miTurno !== turno.current) return ultima.current ?? respuesta.data;
                actual.current = { pagina: page, tamano: limit, estado };
                setPagina(page);
                setTamano(limit);
                setTotal(respuesta.total);
                setPendientes(respuesta.pendientes);
                return respuesta.data;
            } finally {
                if (miTurno === turno.current) setCargando(false);
            }
        })();
        ultima.current = peticion;
        return peticion;
    }, []);

    return { pagina, tamano, total, pendientes, cargando, cargar };
}
