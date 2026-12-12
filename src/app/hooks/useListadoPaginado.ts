/**
 * Página actual de un listado paginado en el servidor.
 * Vuelve a pedir la página cuando cambia `senal` (la lista se refrescó: alta, baja, socket) o se llama `recargar`, sin moverse
 * de página; vuelve a la 1 solo cuando cambia `clave` (el filtro) o el tamaño. Si la página queda fuera de rango retrocede a la
 * última. Con `activo` en false no consulta y deja la lista vacía.
 * `recargarSilencioso` repite la consulta sin activar `cargando` ni avisar fallos (recargas en vivo).
 * `controles` son las props del control de paginación `PedidosPagination`.
 * EN: Server-side page of a list; keeps the page on refresh, resets on filter change.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

export interface PaginaServidor<T> { data: T[]; total: number }

export function useListadoPaginado<T>(
    consultar: (page: number, limit: number) => Promise<PaginaServidor<T>>,
    { clave = '', senal, tamano: tamanoInicial = 10, activo = true, esperaMs = 0, alFallar }: {
        clave?: string; senal?: unknown; tamano?: number; activo?: boolean; esperaMs?: number; alFallar?: (error: unknown) => void;
    },
) {
    const [filas, setFilas] = useState<T[]>([]);
    const [total, setTotal] = useState(0);
    const [pagina, setPagina] = useState(1);
    const [tamano, setTamano] = useState(tamanoInicial);
    const [version, setVersion] = useState(0);
    const [cargando, setCargando] = useState(false);
    const [error, setError] = useState<Error | null>(null);
    const claveAnterior = useRef(clave);
    const consultarRef = useRef(consultar);
    useEffect(() => { consultarRef.current = consultar; }); // Última versión, guardada en un efecto y no durante el render.
    const falloRef = useRef(alFallar);
    useEffect(() => { falloRef.current = alFallar; }); // Última versión, guardada en un efecto y no durante el render.
    // La próxima consulta es una recarga en vivo: sin indicador de carga ni avisos.
    const silenciosaRef = useRef(false);

    useEffect(() => {
        const cambioFiltro = claveAnterior.current !== clave;
        if (cambioFiltro && pagina !== 1) {
            claveAnterior.current = clave;
            setPagina(1);
            return undefined;
        }
        claveAnterior.current = clave;
        if (!activo) {
            // eslint-disable-next-line react-hooks/set-state-in-effect -- Máquina de estados de consulta paginada con espera, modo silencioso y reinicio de página gobernados por refs; no es derivable durante el render.
            setFilas([]);
            setTotal(0);
            setCargando(false);
            return undefined;
        }
        let cancelado = false;
        const enSilencio = silenciosaRef.current;
        silenciosaRef.current = false;
        if (!enSilencio) setCargando(true);
        const temporizador = setTimeout(() => {
            consultarRef.current(pagina, tamano)
                .then((respuesta) => {
                    if (cancelado) return;
                    const ultima = Math.max(1, Math.ceil(respuesta.total / tamano));
                    setError(null);
                    setTotal(respuesta.total);
                    if (pagina > ultima) setPagina(ultima);
                    else setFilas(respuesta.data);
                })
                .catch((fallo) => {
                    // En silencio se conservan las filas visibles.
                    if (cancelado || enSilencio) return;
                    setError(fallo as Error);
                    falloRef.current?.(fallo);
                })
                .finally(() => { if (!cancelado) setCargando(false); });
        }, cambioFiltro ? esperaMs : 0);
        return () => {
            cancelado = true;
            clearTimeout(temporizador);
        };
    }, [clave, senal, version, pagina, tamano, activo, esperaMs]);

    const recargar = useCallback(() => setVersion((v) => v + 1), []);
    const recargarSilencioso = useCallback(() => {
        silenciosaRef.current = true;
        setVersion((v) => v + 1);
    }, []);
    const cambiarTamano = useCallback((nuevo: number) => { setTamano(nuevo); setPagina(1); }, []);

    return {
        filas, total, pagina, setPagina, cargando, error, recargar, recargarSilencioso,
        totalPaginas: Math.max(1, Math.ceil(total / tamano)),
        controles: { pagina, tamanoPagina: tamano, total, filas: filas.length, cargando, onPaginaChange: setPagina, onTamanoChange: cambiarTamano },
    };
}
