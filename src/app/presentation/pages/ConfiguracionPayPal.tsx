import { useState } from 'react';
import { paypal } from '@/app/services/paypalService';

// Genera parámetros del servidor sin pedir ni almacenar el secreto en el navegador.
export default function ConfiguracionPayPal() {
    const [modo, cambiarModo] = useState('sandbox');
    const [tenant, cambiarTenant] = useState('');
    const [client, cambiarClient] = useState('');
    const [monto, cambiarMonto] = useState('1.00');
    const [ocupado, bloquear] = useState(false);
    const [mensaje, informar] = useState('');
    const probar = async () => {
        bloquear(true);
        try {
            await paypal.probar();
            informar('Conexión OAuth correcta con la configuración activa del servidor.');
        } catch {
            informar('No se pudo conectar. Revisa la sesión, el tenant, las credenciales y el dominio permitido.');
        } finally { bloquear(false); }
    };
    return <main className="container py-4" style={{ maxWidth: 620 }}>
        <section className="card p-4 shadow-sm d-grid gap-3">
            <h2>Configurar PayPal</h2>
            <label>Entorno<select className="form-select" value={modo} onChange={e => cambiarModo(e.target.value)}>
                <option value="sandbox">Sandbox · Pruebas</option><option value="live">Live · Dinero real</option>
            </select></label>
            <label>ID del tenant<input className="form-control" value={tenant} onChange={e => cambiarTenant(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))} /></label>
            <label>Client ID<input className="form-control" value={client} onChange={e => cambiarClient(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))} /></label>
            <label>Importe fijo en USD<input className="form-control" type="number" min="0.01" max="999999.99" step="0.01" value={monto} onChange={e => cambiarMonto(e.target.value)} /></label>
            <p>Guarda estas variables en el servidor, agrega PAYPAL_CLIENT_SECRET en su gestor de secretos y reinicia el backend. Live requiere HTTPS.</p>
            {tenant && client && Number(monto) > 0 && Number(monto) <= 999999.99 && /^\d+(\.\d{1,2})?$/.test(monto)
                ? <pre className="bg-light text-dark p-3">{[
                    'PAYPAL_MODE=' + modo, 'PAYPAL_TENANT_ID=' + tenant, 'PAYPAL_CLIENT_ID=' + client,
                    'PAYPAL_AMOUNT=' + Number(monto).toFixed(2), 'PAYPAL_RETURN_URL=' + location.origin + '/paypal/pago',
                ].join('\n')}</pre> : <small>Completa los campos para generar la configuración.</small>}
            <button className="btn btn-primary" disabled={ocupado} onClick={probar}>{ocupado ? 'Conectando…' : 'Probar configuración del servidor'}</button>
            <div role="status">{mensaje}</div>
        </section>
    </main>;
}
