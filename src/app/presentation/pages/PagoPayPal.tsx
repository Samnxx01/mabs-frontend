import { useEffect, useState } from 'react';
import { paypal, type EstadoPayPal } from '@/app/services/paypalService';

// El retorno solo habilita el botón. Recargar la página nunca captura dinero.
export default function PagoPayPal() {
    const params = new URLSearchParams(location.search);
    const cancelado = params.has('cancelado');
    const token = cancelado ? null : params.get('token');
    const [estado, actualizar] = useState<EstadoPayPal>();
    const [ocupado, bloquear] = useState(false);
    const [error, informar] = useState('');
    const [recibo, completar] = useState('');
    useEffect(() => {
        const control = new AbortController();
        paypal.estado(control.signal).then(data => {
            if (!control.signal.aborted) actualizar(data);
        }).catch(() => {
            if (!control.signal.aborted) informar('PayPal no está disponible para esta sesión.');
        });
        return () => control.abort();
    }, []);
    const pagar = async () => {
        bloquear(true);
        informar('');
        try {
            if (token) {
                const pago = await paypal.confirmar(token);
                completar(pago.recibo);
                bloquear(false);
            } else {
                const orden = await paypal.crear();
                window.location.assign(orden.url);
            }
        } catch {
            informar(token ? 'Sin confirmación. Revisa la actividad de PayPal antes de iniciar otro pago.' : 'No se pudo iniciar el pago.');
            bloquear(false);
        }
    };
    return <main className="container py-5" style={{ maxWidth: 480 }}>
        <section className="card shadow-sm p-4 text-center">
            <h2>Pago con PayPal</h2>
            {estado ? <>
                <p>{estado.modo === 'sandbox' ? 'Sandbox · Pago de prueba' : 'Pago real'}</p>
                <strong className="fs-2 mb-3">USD {estado.monto}</strong>
                {cancelado && <p>Cancelaste el pago en PayPal.</p>}
                {recibo ? <p role="status">Pago confirmado · Recibo {recibo}</p> :
                    <button className="btn btn-warning rounded-pill fw-bold" disabled={ocupado} onClick={pagar}>
                        {ocupado ? 'Procesando…' : token ? 'Confirmar y pagar' : 'Continuar a PayPal'}
                    </button>}
            </> : !error && <p>Cargando importe…</p>}
            {error && <p role="alert" className="mt-3">{error}</p>}
        </section>
    </main>;
}
