import { apiFetch } from './api';

export interface PaletaColores {
  COLOR_PRIMARY: string;
  COLOR_ACCENT: string;
  COLOR_LIGHT: string;
  COLOR_BG: string;
  COLOR_CHAMPAGNE: string;
  COLOR_SUNSET: string;
  COLOR_SURFACE: string;
  COLOR_TEXT: string;
  COLOR_MUTED: string;
  COLOR_ON_PRIMARY: string;
}

export interface EmailPaleta {
  _id: string;
  iud?: string;
  id?: string;
  nombre: string;
  activa: boolean;
  colores: PaletaColores;
  tiposAsignados: TipoCorreo[];
  contenidoPlantillas?: Partial<Record<TipoCorreo, ContenidoCorreo>>;
  fechaCreacion: string;
  fechaActualizacion?: string;
}

export const DEFAULT_COLORS: PaletaColores = {
  COLOR_PRIMARY: '',
  COLOR_ACCENT: '',
  COLOR_LIGHT: '',
  COLOR_BG: '',
  COLOR_CHAMPAGNE: '',
  COLOR_SUNSET: '',
  COLOR_SURFACE: '',
  COLOR_TEXT: '',
  COLOR_MUTED: '',
  COLOR_ON_PRIMARY: '',
};

export const COLOR_LABELS: Record<keyof PaletaColores, string> = {
  COLOR_PRIMARY: 'Principal (botones, titulos)',
  COLOR_ACCENT: 'Acento (badges, pasos)',
  COLOR_LIGHT: 'Claro (fondo de iconos)',
  COLOR_BG: 'Fondo exterior',
  COLOR_CHAMPAGNE: 'Champagne (header/footer)',
  COLOR_SUNSET: 'Sunset (bordes internos)',
  COLOR_SURFACE: 'Fondo de tarjeta',
  COLOR_TEXT: 'Texto principal',
  COLOR_MUTED: 'Texto secundario',
  COLOR_ON_PRIMARY: 'Texto sobre botones',
};

// La API publica enmascara _id como iud. _id es un alias local del ID publico.
export const normalizarPaleta = (paleta: EmailPaleta): EmailPaleta => {
  const id = String(paleta.iud || paleta.id || paleta._id || '').trim();
  if (!id || id === 'undefined' || id === 'null') throw new Error('La paleta no tiene un identificador válido. Recarga el listado.');
  return { ...paleta, _id: id, colores: { ...DEFAULT_COLORS, ...paleta.colores } };
};
const idEnUrl = (id: string): string => {
  const value = String(id || '').trim();
  if (!value || value === 'undefined' || value === 'null') throw new Error('Selecciona una paleta válida.');
  return encodeURIComponent(value);
};
export const listarPaletas = async (): Promise<{ ok: boolean; paletas: EmailPaleta[] }> => {
  const result = await apiFetch('/api/email-paleta', { method: 'GET' });
  return { ...result, paletas: (result.paletas || []).map(normalizarPaleta) };
};
export const crearPaleta = async (data: { nombre: string; colores: PaletaColores; tiposAsignados?: TipoCorreo[]; contenidoPlantillas?: Partial<Record<TipoCorreo, ContenidoCorreo>> }): Promise<{ ok: boolean; paleta: EmailPaleta }> => {
  const result = await apiFetch('/api/email-paleta', { method: 'POST', body: data });
  return { ...result, paleta: normalizarPaleta(result.paleta) };
};
export const actualizarPaleta = async (id: string, data: { nombre?: string; colores?: Partial<PaletaColores>; tiposAsignados?: TipoCorreo[]; contenidoPlantillas?: Partial<Record<TipoCorreo, ContenidoCorreo>> }): Promise<{ ok: boolean; paleta: EmailPaleta }> => {
  const result = await apiFetch('/api/email-paleta/' + idEnUrl(id), { method: 'PUT', body: data });
  return { ...result, paleta: normalizarPaleta(result.paleta) };
};
export const asignarTiposPaleta = async (id: string, tiposAsignados: TipoCorreo[]): Promise<{ ok: boolean; paleta: EmailPaleta }> => {
  const result = await apiFetch('/api/email-paleta/' + idEnUrl(id) + '/tipos', { method: 'PATCH', body: { tiposAsignados } });
  return { ...result, paleta: normalizarPaleta(result.paleta) };
};
export const activarPaleta = async (id: string): Promise<{ ok: boolean; paleta: EmailPaleta }> => {
  const result = await apiFetch('/api/email-paleta/' + idEnUrl(id) + '/activar', { method: 'PATCH' });
  return { ...result, paleta: normalizarPaleta(result.paleta) };
};
export const eliminarPaleta = (id: string): Promise<{ ok: boolean; msg: string }> =>
  apiFetch('/api/email-paleta/' + idEnUrl(id), { method: 'DELETE' });

export type TipoCorreo =
  | 'activacion-membresia'
  | 'verificacion-cuenta'
  | 'verificacion-membresia'
  | 'recuperar-contrasena'
  | 'cambio-contrasena'
  | 'referido-vencimiento'
  | 'pago-cancelado'
  | 'bienvenida-usuario-global';

export const TIPOS_CORREO: { value: TipoCorreo; label: string }[] = [
  { value: 'activacion-membresia', label: 'Activacion de membresia' },
  { value: 'verificacion-cuenta', label: 'Verificacion de cuenta' },
  { value: 'verificacion-membresia', label: 'Verificación de membresía' },
  { value: 'recuperar-contrasena', label: 'Recuperar contrasena' },
  { value: 'cambio-contrasena', label: 'Cambio de contrasena' },
  { value: 'referido-vencimiento', label: 'Referido por vencer' },
  { value: 'pago-cancelado', label: 'Pago cancelado' },
  { value: 'bienvenida-usuario-global', label: 'Bienvenida usuario global' },
];

export type ContenidoCorreo = Record<string, string>;

export interface CampoContenido {
  key: string;
  label: string;
  placeholder: string;
  type?: 'text' | 'number' | 'textarea';
}

export const CAMPOS_CONTENIDO: Record<TipoCorreo, CampoContenido[]> = {
  'verificacion-membresia': [
    { key: 'asunto', label: 'Asunto del envío real', placeholder: 'Verifica tu correo en MABS' },
    { key: 'enlaceActivacion', label: 'Enlace de ejemplo (el real se genera por usuario)', placeholder: 'https://…/api/verificar/token' },
    { key: 'heroTitle', label: 'Título', placeholder: 'Verifica tu cuenta en MABS' },
    { key: 'heroSub', label: 'Subtítulo', placeholder: 'Verifica tu correo para poder ingresar.' },
    { key: 'bodyText', label: 'Mensaje', placeholder: 'Confirma que este correo te pertenece para poder ingresar a tu cuenta.', type: 'textarea' },
    { key: 'ctaText', label: 'Texto del botón', placeholder: 'Verificar cuenta' },
    { key: 'step1', label: 'Paso 1', placeholder: 'Pulsa el botón para verificar tu correo.' },
    { key: 'step2', label: 'Paso 2', placeholder: 'Espera la confirmación de cuenta verificada.' },
    { key: 'step3', label: 'Paso 3', placeholder: 'Inicia sesión y completa tu registro.' },
  ],
  'activacion-membresia': [
    { key: 'contrasenaTemporal', label: 'Contrasena temporal (ejemplo)', placeholder: 'Ab3$xR7m' },
  ],
  'verificacion-cuenta': [
    { key: 'enlaceActivacion', label: 'Enlace activacion (ejemplo)', placeholder: 'https://…/api/verificar/token', type: 'text' },
    { key: 'heroTitle', label: 'Titulo', placeholder: 'Verifica tu cuenta en MABS', type: 'text' },
    { key: 'heroSub', label: 'Subtitulo', placeholder: 'Tu acceso ya está casi listo.', type: 'text' },
    {
      key: 'bodyText',
      label: 'Texto principal',
      placeholder:
        'Para activar tu cuenta y completar el registro, confirma tu correo con el siguiente enlace seguro.',
      type: 'textarea',
    },
    { key: 'ctaText', label: 'Texto del boton', placeholder: 'Activar cuenta', type: 'text' },
    { key: 'step1', label: 'Paso 1', placeholder: 'Haz clic en «Activar cuenta».', type: 'text' },
    { key: 'step2', label: 'Paso 2', placeholder: 'Completa la activación en la página que se abre.', type: 'text' },
    { key: 'step3', label: 'Paso 3', placeholder: 'Accede a tu espacio en MABS.', type: 'text' },
  ],
  'recuperar-contrasena': [],
  'cambio-contrasena': [
  ],
  'referido-vencimiento': [
    { key: 'nombrePadre', label: 'Nombre del invitado (ejemplo)', placeholder: 'Carlos Perez' },
    { key: 'enlaceReferido', label: 'Enlace de referido (ejemplo)', placeholder: 'https://mabs.com/membresia/pago/token-demo' },
  ],
  'pago-cancelado': [
    { key: 'emailCliente', label: 'Correo del cliente (ejemplo)', placeholder: 'cliente@ejemplo.com' },
    { key: 'referencia', label: 'Referencia de pago (ejemplo)', placeholder: 'MABS-0001-000042' },
    { key: 'enlaceReintento', label: 'Enlace para reintentar (ejemplo)', placeholder: 'https://mabs.com/membresia' },
  ],
  'bienvenida-usuario-global': [
    { key: 'tituloSaludo', label: 'Titulo / saludo', placeholder: 'Hola Juan Pixel', type: 'text' },
    { key: 'nombreEmpresa', label: 'Nombre empresa (vacío = ocultar)', placeholder: 'MABS BY GABS', type: 'text' },
    { key: 'etiquetaEmpresa', label: 'Etiqueta empresa', placeholder: 'Empresa:', type: 'text' },
    { key: 'textoPrincipal', label: 'Mensaje principal (negrita)', placeholder: 'Bienvenido, te acabas de vincular con la empresa.', type: 'textarea' },
    { key: 'textoSecundario', label: 'Mensaje de cierre', placeholder: 'Gracias por ser parte de la familia.', type: 'textarea' },
    { key: 'enlaceVerificacion', label: 'Enlace activacion (vacío = sin bloque)', placeholder: 'https://…/api/verificar/token', type: 'text' },
    {
      key: 'textoBloqueVerificacion',
      label: 'Texto antes del boton',
      placeholder: 'Activa tu cuenta con el siguiente enlace:',
      type: 'textarea',
    },
    { key: 'textoBotonVerificacion', label: 'Texto del boton', placeholder: 'Activar cuenta', type: 'text' },
    { key: 'footerLine1', label: 'Pie linea 1', placeholder: '© 2026 MABS · Todos los derechos reservados', type: 'text' },
    { key: 'footerLine2', label: 'Pie linea 2 (opcional)', placeholder: '', type: 'textarea' },
    { key: 'asuntoReferencia', label: 'Asunto (referencia envío real)', placeholder: 'Bienvenido a MABS', type: 'text' },
  ],
};

export const previewEmail = async (
  tipo: TipoCorreo,
  colores: Partial<PaletaColores>,
  contenido: ContenidoCorreo = {}
): Promise<string> => {
  const response: Response = await apiFetch('/api/email-paleta/preview', {
    method: 'POST',
    body: { tipo, colores, contenido },
    responseType: 'raw',
  });
  return response.text();
};
