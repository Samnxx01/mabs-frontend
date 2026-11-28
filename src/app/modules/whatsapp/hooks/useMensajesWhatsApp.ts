import { useCallback, useEffect, useState } from 'react';
import { enviarMensajeWhatsApp, listarMensajesWhatsApp, marcarLeidoWhatsApp } from '../api/whatsapp.api';
import type { MensajeWhatsApp } from '../types/whatsapp.types';

const INTERVALO_MS = 10_000;
const VACIO = { telefono: '', texto: '', plantilla: '', idioma: 'es' };

/** Bandeja de mensajes (se consulta cada 10 s con la pestaña visible) y formulario de envío. */
export function useMensajesWhatsApp() {
  const [mensajes, setMensajes] = useState<MensajeWhatsApp[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [formulario, setFormulario] = useState(VACIO);
  const [enviando, setEnviando] = useState(false);

  const recargar = useCallback(async () => {
    try {
      setMensajes(await listarMensajesWhatsApp());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar los mensajes.');
    }
  }, []);

  useEffect(() => {
    void recargar();
    const intervalo = window.setInterval(() => {
      if (!document.hidden) void recargar();
    }, INTERVALO_MS);
    return () => window.clearInterval(intervalo);
  }, [recargar]);

  const cambiar = useCallback((campo: keyof typeof VACIO, valor: string) => {
    setFormulario((actual) => ({ ...actual, [campo]: valor }));
  }, []);

  const puedeEnviar = Boolean(formulario.telefono.trim() && (formulario.texto.trim() || formulario.plantilla.trim()));

  /** Con plantilla se ignora el texto libre. Lanza el error para que la pantalla lo avise. */
  const enviar = useCallback(async () => {
    const { telefono, texto, plantilla, idioma } = formulario;
    setEnviando(true);
    try {
      await enviarMensajeWhatsApp(plantilla.trim() ? { telefono, plantilla, idioma } : { telefono, texto });
      setFormulario({ ...VACIO, telefono });
      await recargar();
    } finally {
      setEnviando(false);
    }
  }, [formulario, recargar]);

  return { mensajes, error, formulario, enviando, puedeEnviar, cambiar, enviar, recargar, marcarLeido: marcarLeidoWhatsApp };
}
