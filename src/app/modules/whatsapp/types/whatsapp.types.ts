export interface EstadoWhatsApp {
  /** Claves que aún no tienen valor activo. */
  faltantes: string[];
  /** URL a pegar en el App Dashboard de Meta; vacía si el backend no conoce su dominio público. */
  webhookUrl: string;
  numero: { display_phone_number?: string; verified_name?: string; quality_rating?: string } | null;
  errorConexion: string | null;
}

export interface MensajeWhatsApp {
  wamid: string;
  direccion: 'ENTRANTE' | 'SALIENTE';
  telefono: string;
  nombreContacto?: string;
  tipo?: string;
  texto?: string;
  estado?: string;
  error?: string;
  fechaMensaje: string;
}

export interface EnvioWhatsApp {
  telefono: string;
  texto?: string;
  plantilla?: string;
  idioma?: string;
}
