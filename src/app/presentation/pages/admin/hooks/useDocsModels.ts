import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
    buscarDocsCampo,
    listarDocsModels,
    listarDocsModulos,
    obtenerEstadoDocsWatcher,
    sincronizarDocsModels,
    type DocsCampoEncontrado,
    type DocsModelItem,
    type DocsModulo,
    type DocsWatcherEstado,
} from '@/app/services/docsModelsService';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';

const LIMITE = 30;

/** Mensaje legible a partir de un error desconocido. */
const mensajeError = (e: unknown): string => (e instanceof Error ? e.message : 'Error inesperado');

/**
 * Estado, efectos y acciones de la pantalla de documentación de colecciones.
 * @returns Listado filtrado y paginado, búsqueda por campo, estado del watcher y colección seleccionada.
 */
export function useDocsModels() {
    const [modulos, setModulos] = useState<DocsModulo[]>([]);
    // Filtros agrupados: cambiar cualquier filtro reinicia la paginación.
    const [filtros, setFiltros] = useState({ modulo: '', q: '', pagina: 1 });
    const { modulo, q, pagina } = filtros;
    const [campoQ, setCampoQ] = useState('');
    const [listado, setListado] = useState<{ items: DocsModelItem[]; total: number }>({ items: [], total: 0 });
    const { items, total } = listado;
    const [camposHallados, setCamposHallados] = useState<DocsCampoEncontrado[] | null>(null);
    const [watcher, setWatcher] = useState<DocsWatcherEstado | null>(null);
    const [seleccion, setSeleccion] = useState<string | null>(null);
    // Estado de petición agrupado (cargando + último error).
    const [peticion, setPeticion] = useState<{ cargando: boolean; error: string | null }>({ cargando: false, error: null });
    const { cargando, error } = peticion;
    const setCargando = (v: boolean) => setPeticion((p) => ({ ...p, cargando: v }));
    const setError = (v: string | null) => setPeticion((p) => ({ ...p, error: v }));
    // Campo de la última búsqueda ejecutada (no lo que se esté escribiendo).
    const campoBuscadoRef = useRef('');
    // Filtros vigentes, para descartar respuestas en vivo de una consulta que ya cambió.
    const filtrosRef = useRef(filtros);
    useEffect(() => { filtrosRef.current = filtros; }, [filtros]);

    const totalPaginas = useMemo(() => Math.max(1, Math.ceil(total / LIMITE)), [total]);

    const cargar = useCallback(async () => {
        setCargando(true);
        setError(null);
        try {
            const r = await listarDocsModels({ modulo, q, pagina, limite: LIMITE });
            setListado({ items: r.items, total: r.total });
        } catch (e) {
            setError(mensajeError(e));
        } finally {
            setCargando(false);
        }
    }, [modulo, q, pagina]);

    const cargarEstado = useCallback(() => {
        obtenerEstadoDocsWatcher().then(setWatcher).catch(() => setWatcher(null));
    }, []);

    useEffect(() => {
        listarDocsModulos().then(setModulos).catch((e) => setError(mensajeError(e)));
        cargarEstado();
    }, [cargarEstado]);

    // Debounce de 300 ms al escribir/filtrar.
    useEffect(() => {
        const t = setTimeout(() => { void cargar(); }, 300);
        return () => clearTimeout(t);
    }, [cargar]);

    // La documentación cambió en el servidor: se vuelve a consultar sin indicador de carga ni avisos.
    useEventoRealtime('documentacionModelos', () => {
        const pedido = filtrosRef.current;
        listarDocsModels({ ...pedido, limite: LIMITE })
            .then((r) => { if (pedido === filtrosRef.current) setListado({ items: r.items, total: r.total }); })
            .catch(() => { /* se conserva el listado visible */ });
        listarDocsModulos().then(setModulos).catch(() => { /* se conservan los módulos */ });
        cargarEstado();
        const campo = campoBuscadoRef.current;
        if (camposHallados && campo) {
            buscarDocsCampo(campo)
                .then((hallados) => {
                    if (campo === campoBuscadoRef.current) setCamposHallados((previo) => (previo ? hallados : previo));
                })
                .catch(() => { /* se conservan los resultados visibles */ });
        }
    });

    const buscarCampo = async () => {
        if (campoQ.trim().length < 2) { setCamposHallados(null); return; }
        campoBuscadoRef.current = campoQ.trim();
        try {
            setCamposHallados(await buscarDocsCampo(campoQ.trim()));
        } catch (e) {
            setError(mensajeError(e));
        }
    };

    const sincronizar = async () => {
        setCargando(true);
        try {
            await sincronizarDocsModels();
            cargarEstado();
            await cargar();
        } catch (e) {
            setError(mensajeError(e));
            setCargando(false);
        }
    };

    return {
        modulos, modulo, q, pagina, setFiltros, campoQ, setCampoQ, items, total, totalPaginas,
        camposHallados, setCamposHallados, watcher, seleccion, setSeleccion, cargando, error,
        buscarCampo, sincronizar,
    };
}
