/** Estado del transporte tras confirmar la cuenta; enviado no acredita entrega al buzon. */
export interface ResultadoCorreoAlta {
  msg?: string;
  message?: string;
  correoEnvio?: { estado: 'enviado' | 'fallido' | 'no_requerido' | 'pospuesto'; tipo: 'bienvenida' | 'verificacion' };
  /** Compatibilidad con registro publico y cambio de correo anteriores. */
  correoVerificacionEnviado?: boolean;
  /** La cuenta y la intencion se confirmaron en una misma transaccion. No acredita envio. */
  recuperacionAlta?: { correoId: string; configuracionId: string | null; estado: 'pendiente' };
  /** La cuenta existe; un paso administrativo pendiente no se corrige repitiendo el alta. */
  configuracionAlta?: {
    estado: 'completada' | 'pendiente' | 'no_requerida';
    pasosPendientes: string[];
    reintentoAutomatico?: boolean;
  };
}

export interface ResultadoAltaUsuario extends ResultadoCorreoAlta {
  usuario?: Record<string, unknown>;
}
