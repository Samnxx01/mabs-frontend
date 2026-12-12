import { useEffect, useRef, useState } from 'react';
import {
    actualizarUsoDocsModel,
    obtenerDocsModel,
    type DocsModelItem,
} from '@/app/services/docsModelsService';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';

/** Mensaje legible a partir de un error desconocido. */
const mensajeError = (e: unknown): string => (e instanceof Error ? e.message : 'Error inesperado');

/** Uso guardado de cada campo de la colección, indexado por nombre. */
const usosDe = (d: DocsModelItem): Record<string, string> =>
    Object.fromEntries((d.campos ?? []).map((c) => [c.nombre, c.uso || '']));

/**
 * Estado, efectos y acciones del detalle de una colección documentada.
 * @param nombre Modelo que se consulta.
 * @returns Documento, borradores de uso y acción de guardado.
 */
export function useDocsModelDetalle(nombre: string) {
    const [doc, setDoc] = useState<DocsModelItem | null>(null);
    const [uso, setUso] = useState('');
    const [usoCampos, setUsoCampos] = useState<Record<string, string>>({});
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [guardado, setGuardado] = useState(false);
    // Último documento recibido: sirve para saber qué borradores siguen sin editar.
    const docRef = useRef<DocsModelItem | null>(null);
    useEffect(() => { docRef.current = doc; }); // refleja la última versión sin escribir el ref durante el render

    // Al cambiar de modelo se vuelve a encender la carga durante el render (al montar `cargando` ya nace en true).
    useAjustarAlCambiar([nombre], () => setCargando(true));

    useEffect(() => {
        let activo = true;
        obtenerDocsModel(nombre)
            .then((d) => {
                if (!activo) return;
                setDoc(d);
                setUso(d.uso || '');
                setUsoCampos(usosDe(d));
            })
            .catch((e) => activo && setError(mensajeError(e)))
            .finally(() => activo && setCargando(false));
        return () => { activo = false; };
    }, [nombre]);

    // La documentación cambió en el servidor: se actualiza la ficha y solo los usos que no se estén editando.
    useEventoRealtime('documentacionModelos', () => {
        obtenerDocsModel(nombre)
            .then((nuevo) => {
                const anterior = docRef.current;
                if (!anterior || anterior.modelo !== nuevo.modelo) return;
                const usosAnteriores = usosDe(anterior);
                setDoc(nuevo);
                setUso((borrador) => (borrador === (anterior.uso || '') ? nuevo.uso || '' : borrador));
                setUsoCampos((borradores) => Object.fromEntries(
                    Object.entries(usosDe(nuevo)).map(([campo, valor]) => {
                        const borrador = borradores[campo] ?? '';
                        return [campo, borrador === (usosAnteriores[campo] ?? '') ? valor : borrador];
                    }),
                ));
            })
            .catch(() => { /* se conserva la ficha visible */ });
    });

    const guardar = async () => {
        if (!doc) return;
        setGuardando(true);
        setError(null);
        try {
            const actualizado = await actualizarUsoDocsModel(doc.modelo, { uso, campos: usoCampos });
            setDoc(actualizado);
            setGuardado(true);
            setTimeout(() => setGuardado(false), 2000);
        } catch (e) {
            setError(mensajeError(e));
        } finally {
            setGuardando(false);
        }
    };

    return { doc, uso, setUso, usoCampos, setUsoCampos, cargando, guardando, error, guardado, guardar };
}
