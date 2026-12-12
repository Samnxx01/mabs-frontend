/**
 * Estado del banner de transacción: lee el resultado de la URL, anima la entrada y limpia los parámetros.
 */
import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';

export type EstadoTx = 'aprobada' | 'pendiente' | 'rechazada';

export function useBannerTransaccion() {
    const [params, setParams] = useSearchParams();
    const [visible, setVisible] = useState(false);

    const rawEstado = params.get('estado');
    const estado: EstadoTx | null =
        rawEstado === 'aprobada' || rawEstado === 'pendiente' || rawEstado === 'rechazada'
            ? rawEstado : null;

    const referencia = params.get('referencia') ?? params.get('ref') ?? '';
    const monto = params.get('monto') ?? '';
    const moneda = params.get('moneda') ?? '';

    useEffect(() => {
        if (estado) {
            const t = setTimeout(() => setVisible(true), 60);
            return () => clearTimeout(t);
        }
    }, [estado]);

    const cerrar = () => {
        setVisible(false);
        setTimeout(() => {
            params.delete('estado');
            params.delete('referencia');
            params.delete('ref');
            params.delete('monto');
            params.delete('moneda');
            setParams(params, { replace: true });
        }, 300);
    };

    return { estado, referencia, monto, moneda, visible, cerrar };
}
