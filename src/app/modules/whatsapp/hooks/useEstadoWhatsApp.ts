import { useCallback, useState } from 'react';
import { consultarEstadoWhatsApp, suscribirWebhookWhatsApp } from '../api/whatsapp.api';
import type { EstadoWhatsApp } from '../types/whatsapp.types';

/** Prueba de conexión con Meta y suscripción del webhook (solo cuando el usuario lo pide). */
export function useEstadoWhatsApp() {
  const [estado, setEstado] = useState<EstadoWhatsApp | null>(null);
  const [ocupado, setOcupado] = useState(false);

  const probar = useCallback(async () => {
    setOcupado(true);
    try {
      setEstado(await consultarEstadoWhatsApp());
    } finally {
      setOcupado(false);
    }
  }, []);

  const suscribir = useCallback(async () => {
    setOcupado(true);
    try {
      await suscribirWebhookWhatsApp();
    } finally {
      setOcupado(false);
    }
  }, []);

  return { estado, ocupado, probar, suscribir };
}
