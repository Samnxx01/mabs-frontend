import { useCallback, useEffect, useState } from 'react';
import { WHATSAPP_BROWSER_EVENT } from '@/app/realtime/dataRealtime';
import { enviarMensajeWhatsApp, listarMensajesWhatsApp, marcarLeidoWhatsApp } from '../api/whatsapp.api';
import type { MensajeWhatsApp } from '../types/whatsapp.types';
import { ejecutarConAviso } from './avisos';

const VACIO = { telefono: '', texto: '', plantilla: '', idioma: 'es' };

/** Modelo de vista de la bandeja y del envío. La bandeja se vuelve a consultar cuando el socket avisa un cambio. */
export function useMensajesWhatsApp() {
  const [mensajes, setMensajes] = useState<MensajeWhatsApp[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [formulario, setFormulario] = useState(VACIO);
  const [enviando, setEnviando] = useState(false);

  /** Consulta la bandeja con promesas, de modo que los setState ocurren dentro de callbacks. */
  const recargar = useCallback(() => listarMensajesWhatsApp()
    .then((lista) => {
      setMensajes(lista);
      setError(null);
    })
    .catch((e: unknown) => {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar los mensajes.');
    }), []);

  useEffect(() => {
    void recargar();
    const alAvisar = (): void => { void recargar(); };
    window.addEventListener(WHATSAPP_BROWSER_EVENT, alAvisar);
    return () => window.removeEventListener(WHATSAPP_BROWSER_EVENT, alAvisar);
  }, [recargar]);

  const cambiar = useCallback((campo: keyof typeof VACIO, valor: string) => {
    setFormulario((actual) => ({ ...actual, [campo]: valor }));
  }, []);

  /** Con plantilla se ignora el texto libre. */
  const enviarFormulario = async () => {
    const { telefono, texto, plantilla, idioma } = formulario;
    setEnviando(true);
    try {
      await enviarMensajeWhatsApp(plantilla.trim() ? { telefono, plantilla, idioma } : { telefono, texto });
      setFormulario({ ...VACIO, telefono });
      await recargar();
    } finally {
      setEnviando(false);
    }
  };

  const aFila = (mensaje: MensajeWhatsApp) => {
    const entrante = mensaje.direccion === 'ENTRANTE';
    return {
      id: mensaje.wamid,
      titulo: `${entrante ? 'De' : 'Para'} ${mensaje.nombreContacto || mensaje.telefono}`,
      estado: mensaje.estado,
      variante: mensaje.estado === 'failed' ? ('destructive' as const) : ('secondary' as const),
      fecha: new Date(mensaje.fechaMensaje).toLocaleString(),
      contenido: mensaje.texto || `[${mensaje.tipo || 'sin contenido'}]`,
      error: mensaje.error,
      puedeResponder: entrante,
      puedeMarcarLeido: entrante && mensaje.estado !== 'read',
      responder: () => cambiar('telefono', mensaje.telefono),
      marcarLeido: () => void ejecutarConAviso(() => marcarLeidoWhatsApp(mensaje.wamid), 'Marcado como leído.'),
    };
  };

  const usaPlantilla = Boolean(formulario.plantilla.trim());

  return {
    error,
    filas: mensajes.map(aFila),
    sinMensajes: mensajes.length === 0,
    formulario,
    usaPlantilla,
    enviando,
    puedeEnviar: Boolean(formulario.telefono.trim() && (formulario.texto.trim() || usaPlantilla)) && !enviando,
    cambiar,
    enviar: () => void ejecutarConAviso(enviarFormulario, 'Mensaje aceptado por Meta.'),
  };
}

export type MensajesWhatsAppVM = ReturnType<typeof useMensajesWhatsApp>;
