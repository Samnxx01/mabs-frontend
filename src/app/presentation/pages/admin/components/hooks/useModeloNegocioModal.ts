import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import {
    activarModeloNegocio,
    actualizarModeloNegocio,
    crearModeloNegocio,
    eliminarModeloNegocio,
    listarModeloNegocio,
    type ModeloNegocioContenido,
    type ModeloNegocioItem,
} from '@/app/services/modeloNegocioService';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

/** Valor del selector para un contenido que aún no existe. */
export const NUEVO = '__nuevo__';

export type Modo = 'formulario' | 'previsualizar' | 'json';

/** Estructura sin textos para crear un contenido desde cero. */
const CONTENIDO_EN_BLANCO: ModeloNegocioContenido = {
    hero: { badge: '', tituloLinea1: '', tituloLinea2: '', subtitulo: '' },
    resumen: { titulo: '', parrafos: [] },
    flujo: { titulo: '', subtitulo: '', pasos: [] },
    cta: {
        titulo: '',
        subtitulo: '',
        botonPrimario: { texto: '', ruta: '' },
        botonSecundario: { texto: '', ruta: '' },
        nota: '',
    },
};

const mensajeError = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

/**
 * Estado y acciones del modal de contenidos de «Modelo de negocio». Cuando otro administrador cambia los
 * contenidos, la lista se relee en silencio y la selección solo se repinta si no hay cambios sin guardar.
 * @param open Si el modal está abierto.
 * @param onChanged Se llama tras crear, editar, activar o eliminar.
 * @returns Lista, selección, borrador, banderas y acciones.
 */
export function useModeloNegocioModal(open: boolean, onChanged?: () => void) {
    const [items, setItems] = useState<ModeloNegocioItem[]>([]);
    const [seleccionId, setSeleccionId] = useState<string>(NUEVO);
    const [nombre, setNombre] = useState('');
    const [data, setData] = useState<ModeloNegocioContenido>(CONTENIDO_EN_BLANCO);
    const [modo, setModo] = useState<Modo>('formulario');
    const [loading, setLoading] = useState(false);
    const [busy, setBusy] = useState(false);

    const seleccionado = items.find((i) => i.iud === seleccionId) ?? null;

    /** Borrador visible, para saber al llegar una recarga si tiene cambios sin guardar. */
    const borrador = useRef({ seleccionado, seleccionId, nombre, data });
    useEffect(() => { borrador.current = { seleccionado, seleccionId, nombre, data }; }, [seleccionado, seleccionId, nombre, data]);

    const aplicarSeleccion = useCallback((lista: ModeloNegocioItem[], id: string) => {
        const item = lista.find((i) => i.iud === id);
        setSeleccionId(item ? item.iud : NUEVO);
        setNombre(item?.nombre ?? '');
        setData(item ? item.contenido : CONTENIDO_EN_BLANCO);
    }, []);

    /** GET: carga las versiones existentes y selecciona `idPreferido` (o la activa / la primera). */
    const cargar = useCallback(async (idPreferido?: string) => {
        setLoading(true);
        try {
            const res = await listarModeloNegocio();
            const lista = Array.isArray(res?.items) ? res.items : [];
            setItems(lista);
            aplicarSeleccion(lista, idPreferido ?? lista.find((i) => i.activo)?.iud ?? lista[0]?.iud ?? NUEVO);
        } catch (e) {
            toast.error(mensajeError(e, 'No se pudieron cargar los contenidos.'));
        } finally {
            setLoading(false);
        }
    }, [aplicarSeleccion]);

    // Al abrir: vuelve al modo formulario durante el render (sin cascada desde el efecto).
    useAjustarAlCambiar([open, cargar], () => { if (open) setModo('formulario'); }, { incluirMontaje: true });
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
        if (open) void cargar();
    }, [open, cargar]);

    useEventoRealtime('modeloNegocio', () => {
        // Con una acción propia en curso no hace falta: al terminar ya se recarga.
        if (!open || busy || loading) return;
        void listarModeloNegocio()
            .then((res) => {
                const lista = Array.isArray(res?.items) ? res.items : [];
                const { seleccionado: actual, seleccionId: id, nombre: nombreActual, data: dataActual } = borrador.current;
                const sinCambios = nombreActual === (actual?.nombre ?? '')
                    && JSON.stringify(dataActual) === JSON.stringify(actual?.contenido ?? CONTENIDO_EN_BLANCO);
                setItems(lista);
                if (sinCambios) aplicarSeleccion(lista, id);
                // Con cambios sin guardar se conserva lo escrito; si el contenido ya no existe queda como nuevo.
                else if (!lista.some((i) => i.iud === id)) setSeleccionId(NUEVO);
            })
            .catch(() => undefined);
    });

    const ejecutar = async (accion: () => Promise<string | undefined>, exito: string, falla: string) => {
        setBusy(true);
        try {
            const idResultante = await accion();
            toast.success(exito);
            await cargar(idResultante);
            onChanged?.();
        } catch (e) {
            toast.error(mensajeError(e, falla));
        } finally {
            setBusy(false);
        }
    };

    const guardar = () => {
        if (!nombre.trim()) {
            toast.warning('Escribe un nombre para identificar este contenido.');
            return;
        }
        void ejecutar(async () => {
            if (seleccionado) {
                const res = await actualizarModeloNegocio(seleccionado.iud, { nombre, contenido: data });
                return res.item.iud;
            }
            // El primer contenido creado queda activo para que la página pública tenga qué mostrar.
            const res = await crearModeloNegocio({ nombre, contenido: data, activo: items.length === 0 });
            return res.item.iud;
        }, seleccionado ? 'Contenido actualizado.' : 'Contenido creado.', 'No se pudo guardar el contenido.');
    };

    const activar = () => {
        if (!seleccionado) return;
        void ejecutar(async () => {
            await activarModeloNegocio(seleccionado.iud);
            return seleccionado.iud;
        }, 'Contenido activado: ya se muestra en la página pública.', 'No se pudo activar el contenido.');
    };

    const eliminar = () => {
        if (!seleccionado) return;
        void ejecutar(async () => {
            await eliminarModeloNegocio(seleccionado.iud);
            return undefined;
        }, 'Contenido eliminado.', 'No se pudo eliminar el contenido.');
    };

    return {
        items, seleccionId, nombre, setNombre, data, setData, modo, setModo, loading, busy, seleccionado,
        aplicarSeleccion, guardar, activar, eliminar,
    };
}
