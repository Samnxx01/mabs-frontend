import { useEffect, useRef } from 'react';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import terceroService from '@/app/services/terceroService';
import type { DatosFacturacionInvitado } from '@/app/types/carrito/datosFacturacion';
import { conservarIgual } from '@/app/utils/conservarIgual';

/**
 * Vuelve a resolver en silencio el tercero de la cuenta cuando el comprador cambia su dirección o su perfil
 * (por ejemplo, en otra pestaña) mientras revisa el pedido. Un tercero alterno elegido no se reemplaza.
 * @param activo Verdadero solo cuando hay sesión, se está en la revisión y no hay un diálogo abierto.
 * @param aplicar Actualizador del tercero de facturación del checkout.
 */
export function useTerceroCheckoutEnVivo(
    activo: boolean,
    aplicar: (actualizar: (previo: DatosFacturacionInvitado | null) => DatosFacturacionInvitado | null) => void,
): void {
    const activoRef = useRef(activo);
    useEffect(() => { activoRef.current = activo; }); // refleja la última versión sin escribir el ref durante el render

    useEventoRealtime(['direccionPerfil', 'perfilCliente'], () => {
        if (!activoRef.current) return;
        void terceroService.obtenerMiContextoFacturacion()
            .then(({ datosFacturacion }) => {
                // La pantalla pudo cambiar mientras llegaba la respuesta.
                if (!activoRef.current || !datosFacturacion) return;
                aplicar((previo) => (previo?.esTerceroAlterno
                    ? previo
                    : conservarIgual(previo, { ...datosFacturacion, esTerceroAlterno: false })));
            })
            .catch(() => undefined);
    });
}
