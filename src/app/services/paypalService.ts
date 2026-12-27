import { apiFetch } from './api';

export type EstadoPayPal = { modo: 'sandbox' | 'live'; monto: string };

// Las escrituras se solicitan exclusivamente desde acciones explícitas.
export const paypal = {
    estado: (signal: AbortSignal) => apiFetch<EstadoPayPal>('/api/paypal/estado', { signal }),
    probar: () => apiFetch('/api/paypal/probar', { method: 'POST', body: {} }),
    crear: () => apiFetch<{ url: string }>('/api/paypal/crear', { method: 'POST', body: {} }),
    confirmar: (token: string) => apiFetch<{ recibo: string; monto: string }>('/api/paypal/confirmar', {
        method: 'POST', body: { token },
    }),
};
