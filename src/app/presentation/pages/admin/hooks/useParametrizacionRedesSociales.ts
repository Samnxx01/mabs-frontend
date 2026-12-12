import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import {
    completarRedes,
    guardarRedesSociales,
    obtenerRedesSocialesPublico,
    type RedSocial,
    type RedesSociales,
} from '@/app/services/redesSocialesService';

const mensajeError = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

/**
 * Estado y acciones del formulario de redes sociales. Un cambio hecho desde otro lugar se refleja en
 * silencio solo si el formulario no tiene ediciones sin guardar.
 * @param onGuardado Se llama tras guardar correctamente.
 * @returns URL por red, banderas de carga y guardado, y acciones.
 */
export function useParametrizacionRedesSociales(onGuardado?: () => void) {
    const [redes, setRedes] = useState<RedesSociales>(() => completarRedes());
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    /** Lo último que devolvió el servidor: base para saber si hay ediciones pendientes. */
    const base = useRef<RedesSociales>(redes);
    const actuales = useRef<RedesSociales>(redes);
    useEffect(() => { actuales.current = redes; }, [redes]);

    const aplicar = useCallback((delServidor: RedesSociales) => {
        base.current = delServidor;
        setRedes(delServidor);
    }, []);

    const cargar = useCallback(async () => {
        setLoading(true);
        try {
            const res = await obtenerRedesSocialesPublico();
            aplicar(completarRedes(res?.redes));
        } catch (e) {
            toast.error(mensajeError(e, 'No se pudieron cargar las redes sociales.'));
        } finally {
            setLoading(false);
        }
    }, [aplicar]);

    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    useEffect(() => { void cargar(); }, [cargar]);

    useEventoRealtime('redesSociales', () => {
        void obtenerRedesSocialesPublico()
            .then((res) => {
                if (JSON.stringify(actuales.current) !== JSON.stringify(base.current)) return;
                aplicar(completarRedes(res?.redes));
            })
            .catch(() => undefined);
    });

    const cambiar = (red: RedSocial, valor: string) => setRedes((actual) => ({ ...actual, [red]: valor }));

    const guardar = async () => {
        setSaving(true);
        try {
            const res = await guardarRedesSociales(redes);
            aplicar(completarRedes(res?.redes));
            toast.success(res?.msg || 'Redes sociales guardadas.');
            onGuardado?.();
        } catch (e) {
            toast.error(mensajeError(e, 'No se pudieron guardar las redes sociales.'));
        } finally {
            setSaving(false);
        }
    };

    return { redes, loading, saving, cambiar, guardar };
}
