import { useCallback, useEffect, useState } from 'react';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { completarRedes, obtenerRedesSocialesPublico, type RedesSociales } from '@/app/services/redesSocialesService';

/**
 * Redes configuradas que resume la tarjeta del Dashboard; se releen cuando cambian.
 * @returns `redes` y `recargar`.
 */
export function useRedesSocialesResumen() {
    const [redes, setRedes] = useState<RedesSociales>(() => completarRedes());

    const recargar = useCallback(async () => {
        try {
            const res = await obtenerRedesSocialesPublico();
            setRedes(completarRedes(res?.redes));
        } catch {
            /* sin datos: la tarjeta muestra el estado vacío */
        }
    }, []);

    useEffect(() => { void recargar(); }, [recargar]);
    useEventoRealtime('redesSociales', () => { void recargar(); });

    return { redes, recargar };
}
