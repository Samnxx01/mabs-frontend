/**
 * Ayuda de facturación electrónica DIAN: qué significa cada estado, cada código de respuesta, cada evento del historial
 * y cada regla de validación (notificación o rechazo), por qué ocurre y cómo corregirla.
 * Lógica pura (sin React, HTTP ni almacenamiento): la consumen los componentes de ayuda.
 * EN: Pure DIAN help catalog: states, response codes, history events and validation rules.
 */

/** Explicación de un estado, código o regla. EN: Help entry. */
export interface AyudaDian {
  titulo: string;
  significado: string;
  porQue?: string;
  comoCorregir?: string;
}

/** Regla extraída de un mensaje de la DIAN. EN: Parsed DIAN rule. */
export interface ReglaDian {
  codigo: string;
  efecto: 'Rechazo' | 'Notificación';
  mensaje: string;
}

/** Estados de la factura electrónica en MABS (transmission.status). */
export const AYUDA_ESTADOS_DIAN: Readonly<Record<string, AyudaDian>> = Object.freeze({
  NOT_REQUESTED: {
    titulo: 'Sin transmitir',
    significado: 'La factura existe en MABS pero todavía no se ha enviado a la DIAN.',
    comoCorregir: 'Pulsa «Transmitir DIAN» o activa la transmisión automática en la configuración de transmisión.',
  },
  PENDING: {
    titulo: 'Pendiente de envío',
    significado: 'MABS registró la solicitud y está preparando el XML firmado para enviarlo.',
    comoCorregir: 'Espera unos segundos y actualiza. Si no avanza, revisa el historial: un error de configuración lo deja en «Falló el envío».',
  },
  SENT: {
    titulo: 'Enviada a la DIAN',
    significado: 'La DIAN recibió el ZIP y entregó un ZipKey, pero aún no ha dicho si la acepta. «Recibida» no es «validada».',
    comoCorregir: 'Consulta el ZipKey en el Consultor DIAN. Si responde «Batch en proceso de validación», espera y vuelve a consultar.',
  },
  ACCEPTED: {
    titulo: 'Aceptada por la DIAN',
    significado: 'La DIAN validó la factura: ya está expedida y se puede entregar al cliente con su CUFE, QR y fecha de validación.',
    porQue: 'Puede traer «notificaciones»: no impiden la aceptación, pero indican datos que conviene corregir en las próximas facturas.',
    comoCorregir: 'Una factura aceptada no se puede reconstruir ni reenviar. Para anularla o corregirla se emite una nota crédito.',
  },
  REJECTED: {
    titulo: 'Rechazada por la DIAN',
    significado: 'La DIAN encontró reglas con efecto «Rechazo»: la factura no tiene validez fiscal.',
    comoCorregir: 'Corrige cada regla de rechazo (pulsa su botón de ayuda), reconstruye la factura y reenvíala con el mismo número.',
  },
  FAILED: {
    titulo: 'Falló el envío',
    significado: 'No se pudo entregar el documento a la DIAN (configuración incompleta, certificado, conexión o error del servicio).',
    comoCorregir: 'Lee el mensaje del último intento, corrige la causa en Configuración DIAN y vuelve a transmitir.',
  },
});

/** Códigos de respuesta de la DIAN (StatusCode de GetStatusZip / GetStatus). */
export const AYUDA_CODIGOS_RESPUESTA: Readonly<Record<string, AyudaDian>> = Object.freeze({
  '00': {
    titulo: '00 · Procesado correctamente',
    significado: 'La DIAN validó el documento (IsValid = true). Si hay reglas listadas, son notificaciones que no bloquean.',
  },
  '99': {
    titulo: '99 · Validación con errores',
    significado: 'El documento tiene reglas de rechazo; la factura queda rechazada.',
    comoCorregir: 'Corrige las reglas marcadas como «Rechazo», reconstruye y reenvía.',
  },
  '98': {
    titulo: '98 · En proceso de validación',
    significado: 'La DIAN aún está validando el lote. No es un error.',
    comoCorregir: 'Espera unos minutos y consulta otra vez el mismo ZipKey.',
  },
  '66': {
    titulo: '66 · No encontrado',
    significado: 'La DIAN no encuentra el documento o el ZipKey consultado en este ambiente.',
    comoCorregir: 'Comprueba que consultas en el mismo ambiente (habilitación o producción) en que se envió y que el ZipKey/CUFE es correcto.',
  },
  '90': {
    titulo: '90 · TrackId no encontrado',
    significado: 'El identificador consultado no existe para el emisor.',
    comoCorregir: 'Verifica el ZipKey en «Ver detalle» del historial del envío.',
  },
});

/** Eventos del historial DIAN de una factura. */
export const AYUDA_EVENTOS_DIAN: Readonly<Record<string, AyudaDian>> = Object.freeze({
  ENVIO_INICIADO: { titulo: 'Envío iniciado', significado: 'MABS empezó a firmar y empaquetar el XML para enviarlo.' },
  ENVIO_EXITOSO: { titulo: 'Envío exitoso', significado: 'La DIAN recibió el ZIP y devolvió un ZipKey. Falta su resultado de validación.' },
  ENVIO_FALLIDO: { titulo: 'Envío fallido', significado: 'El envío no llegó a la DIAN o fue rechazado en la recepción.', comoCorregir: 'Lee el mensaje del evento y corrige la configuración indicada.' },
  REINTENTO: { titulo: 'Reintento', significado: 'Se volvió a enviar la factura después de un fallo o de reconstruirla.' },
  CONSULTA_ESTADO: { titulo: 'Consulta de estado', significado: 'Se consultó el resultado del envío por ZipKey.' },
  CONSULTA_CUFE: { titulo: 'Consulta por CUFE', significado: 'Se consultó el documento en la DIAN por su CUFE.' },
  ACEPTADA_DIAN: { titulo: 'Aceptada DIAN', significado: 'Resultado definitivo: la DIAN validó la factura. Sus archivos son el ZIP y el XML que la DIAN aceptó.' },
  RECHAZADA_DIAN: { titulo: 'Rechazada DIAN', significado: 'Resultado definitivo: la DIAN rechazó la factura por las reglas listadas.', comoCorregir: 'Corrige las reglas de rechazo, reconstruye y reenvía.' },
});

/** Reglas de validación frecuentes (Anexo Técnico de factura electrónica de venta 1.9). */
export const AYUDA_REGLAS_DIAN: Readonly<Record<string, AyudaDian>> = Object.freeze({
  FAJ43B: {
    titulo: 'FAJ43b · Nombre del emisor distinto al RUT',
    significado: 'El nombre o razón social del emisor no coincide con el registrado en el RUT para ese NIT.',
    porQue: 'La DIAN compara el texto exacto. En personas naturales el RUT suele registrar apellidos y nombres en un orden y con tildes específicos.',
    comoCorregir: 'En Configuración DIAN escribe la razón social exactamente como aparece en el RUT (apellidos y nombres, o razón social) y verifica que el RUT esté actualizado con la responsabilidad 52 (facturador electrónico).',
  },
  FAJ44B: {
    titulo: 'FAJ44b · NIT del emisor no corresponde al nombre',
    significado: 'El NIT informado no corresponde, según el RUT, a la razón social enviada.',
    porQue: 'Suele aparecer junto con FAJ43b: la DIAN no logra emparejar NIT y nombre.',
    comoCorregir: 'Revisa NIT y dígito de verificación en Configuración DIAN y la razón social exacta del RUT.',
  },
  FAJ73: {
    titulo: 'FAJ73 · Código postal del emisor inválido (ubicación física)',
    significado: 'El código postal (cbc:PostalZone) de la dirección física del emisor no tiene una estructura válida.',
    porQue: 'La DIAN valida el código contra la lista oficial de códigos postales de Colombia (6 dígitos, asignados por 4-72).',
    comoCorregir: 'Consulta el código exacto de tu dirección en visor.codigopostal.gov.co y corrígelo en Configuración DIAN → Código postal.',
  },
  FAJ74: {
    titulo: 'FAJ74 · Código postal del emisor inválido (dirección fiscal)',
    significado: 'El mismo código postal, en la dirección de registro (RUT) del emisor, no tiene estructura válida.',
    porQue: 'MABS envía la misma dirección como ubicación física y como dirección fiscal; por eso FAJ73 y FAJ74 aparecen juntas.',
    comoCorregir: 'Corrige el código postal en Configuración DIAN (visor.codigopostal.gov.co); se arreglan las dos reglas a la vez.',
  },
  FAJ26: {
    titulo: 'FAJ26 · Responsabilidad fiscal del emisor no válida',
    significado: 'El código de responsabilidad fiscal del emisor no está en la lista vigente.',
    comoCorregir: 'Usa solo O-13, O-15, O-23, O-47 o R-99-PN en Configuración DIAN (O-99 ya no existe).',
  },
  FAK26: {
    titulo: 'FAK26 · Responsabilidad fiscal del cliente no válida',
    significado: 'El TaxLevelCode del adquirente no está en la lista vigente.',
    porQue: 'Las facturas creadas antes de la corrección enviaban «O-99» al cliente, código que ya no existe en la lista.',
    comoCorregir: 'Corregido en MABS: el XML envía solo O-13, O-15, O-23, O-47 o R-99-PN (R-99-PN por defecto). Aplica desde el despliegue a las nuevas facturas y a las reconstruidas.',
  },
  FAK24: {
    titulo: 'FAK24 · Identificación del cliente',
    significado: 'El tipo o número de documento del adquirente no es válido.',
    comoCorregir: 'Revisa el tipo y número de documento del tercero (cliente).',
  },
  FAK25: {
    titulo: 'FAK25 · DV del cliente incorrecto',
    significado: 'El dígito de verificación del NIT del adquirente no corresponde.',
    comoCorregir: 'Corrige el DV en el tercero o déjalo vacío para que MABS lo calcule.',
  },
  FAD09A: {
    titulo: 'FAD09a · Fecha anterior a la autorización',
    significado: 'La fecha de emisión es anterior al inicio de vigencia de la resolución de numeración.',
    comoCorregir: 'Revisa la «vigencia desde» de la resolución en Configuración DIAN.',
  },
  FAD09B: {
    titulo: 'FAD09b · Fecha posterior a la autorización',
    significado: 'La fecha de emisión es posterior al fin de vigencia de la resolución.',
    comoCorregir: 'Registra una resolución vigente en Configuración DIAN.',
  },
  FAD09E: {
    titulo: 'FAD09e · Fecha de emisión distinta a la de firma',
    significado: 'La DIAN exige que la fecha de emisión coincida con la fecha de firma.',
    comoCorregir: 'Reconstruye la factura: MABS la reemite con la fecha actual y recalcula el CUFE.',
  },
  FAB07A: { titulo: 'FAB07a · Falta la fecha inicial del rango', significado: 'No se encontró la fecha de inicio de la autorización de numeración.', comoCorregir: 'Completa la vigencia de la resolución en Configuración DIAN.' },
  FAB07B: { titulo: 'FAB07b · Fecha inicial del rango distinta', significado: 'La fecha inicial informada no coincide con la resolución vigente del emisor.', comoCorregir: 'Copia exactamente la «vigencia desde» de la resolución DIAN.' },
  FAB08A: { titulo: 'FAB08a · Falta la fecha final del rango', significado: 'No se encontró la fecha de fin de la autorización de numeración.', comoCorregir: 'Completa la vigencia de la resolución en Configuración DIAN.' },
  FAB08B: { titulo: 'FAB08b · Fecha final del rango distinta', significado: 'La fecha final informada no coincide con la resolución vigente.', comoCorregir: 'Copia exactamente la «vigencia hasta» de la resolución DIAN.' },
  FAS01B: {
    titulo: 'FAS01b · Impuestos de cabecera inconsistentes',
    significado: 'El TaxTotal de la factura no corresponde con los impuestos informados en las líneas.',
    comoCorregir: 'Corregido en MABS: la cabecera agrupa los impuestos de las líneas. Reconstruye y reenvía.',
  },
});

/** Explicación por familia de regla cuando el código no está en el catálogo. */
const FAMILIAS: ReadonlyArray<[RegExp, AyudaDian]> = [
  [/^FAJ/i, { titulo: 'Datos del emisor', significado: 'Regla sobre los datos del emisor (NIT, nombre, dirección, responsabilidades).', comoCorregir: 'Revisa los datos del emisor en Configuración DIAN.' }],
  [/^FAK/i, { titulo: 'Datos del cliente', significado: 'Regla sobre los datos del adquirente (documento, nombre, dirección, responsabilidades).', comoCorregir: 'Revisa el tercero (cliente) del pedido y reconstruye la factura.' }],
  [/^FA[BD]/i, { titulo: 'Numeración y resolución', significado: 'Regla sobre la resolución de numeración, prefijo, rango o fechas.', comoCorregir: 'Revisa la resolución de FACTURA_VENTA en Configuración DIAN.' }],
  [/^FA[ST]/i, { titulo: 'Impuestos', significado: 'Regla sobre tributos, tarifas o totales de impuestos.', comoCorregir: 'Revisa las reglas contables/impuestos de los productos.' }],
  [/^FA[UV]/i, { titulo: 'Totales y líneas', significado: 'Regla sobre los totales o las líneas de la factura.', comoCorregir: 'Revisa cantidades, precios y descuentos de los ítems.' }],
];

/** Reglas «Regla: CODIGO, Rechazo|Notificación: mensaje» dentro de un texto. */
const REGLA_RE = /Regla:\s*([A-Za-z0-9]{3,12})\s*,\s*(Rechazo|Notificaci[oó]n)\s*:\s*([^;]*)/gi;

/**
 * Extrae las reglas de un mensaje o de una lista de mensajes de la DIAN (máximo 100, textos acotados).
 * EN: Parses DIAN rules from a message or list of messages.
 */
export function extraerReglasDian(fuente: string | string[] | null | undefined): ReglaDian[] {
  const textos = (Array.isArray(fuente) ? fuente : [fuente]).filter((t): t is string => typeof t === 'string');
  const reglas: ReglaDian[] = [];
  for (const texto of textos) {
    for (const m of texto.slice(0, 20000).matchAll(REGLA_RE)) {
      reglas.push({
        codigo: m[1],
        efecto: m[2].toLowerCase().startsWith('rechazo') ? 'Rechazo' : 'Notificación',
        mensaje: m[3].trim().replace(/\.$/, '').slice(0, 500),
      });
      if (reglas.length >= 100) return reglas;
    }
  }
  return reglas;
}

/** Ayuda de una regla: la del catálogo o la de su familia. EN: Help for a rule code. */
export function ayudaReglaDian(codigo: string, mensaje = ''): AyudaDian {
  const clave = String(codigo || '').toUpperCase();
  const exacta = AYUDA_REGLAS_DIAN[clave];
  if (exacta) return exacta;
  const familia = FAMILIAS.find(([re]) => re.test(clave))?.[1];
  return {
    titulo: `${codigo} · ${familia?.titulo ?? 'Regla DIAN'}`,
    significado: mensaje || familia?.significado || 'Regla del Anexo Técnico de factura electrónica.',
    porQue: familia?.significado,
    comoCorregir: familia?.comoCorregir ?? 'Consulta la regla en el Anexo Técnico de factura electrónica de la DIAN.',
  };
}

/** Ayuda de un estado de la factura. EN: Help for an invoice state. */
export const ayudaEstadoDian = (estado?: string | null): AyudaDian | null =>
  AYUDA_ESTADOS_DIAN[String(estado || 'NOT_REQUESTED').toUpperCase()] ?? null;

/** Ayuda de un código de respuesta de la DIAN. EN: Help for a DIAN status code. */
export const ayudaCodigoRespuestaDian = (codigo?: string | null): AyudaDian | null =>
  AYUDA_CODIGOS_RESPUESTA[String(codigo ?? '').trim()] ?? null;

/** Ayuda de un evento del historial. EN: Help for a history event. */
export const ayudaEventoDian = (tipo?: string | null): AyudaDian | null =>
  AYUDA_EVENTOS_DIAN[String(tipo || '').toUpperCase()] ?? null;

/** StatusCode de la primera respuesta cruda de la DIAN (GetStatusZip). EN: First raw StatusCode. */
export function codigoRespuestaDeRaw(raw: unknown): string | null {
  const primero = Array.isArray(raw) ? raw[0] : raw;
  const codigo = primero && typeof primero === 'object' ? (primero as { StatusCode?: unknown }).StatusCode : null;
  return typeof codigo === 'string' || typeof codigo === 'number' ? String(codigo) : null;
}

/**
 * Mensajes de reglas (ErrorMessage.string) de la respuesta cruda de la DIAN; null si no trae ninguno.
 * EN: Rule messages from the raw DIAN response, or null.
 */
export function reglasDeRaw(raw: unknown): string[] | null {
  const lista = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? [raw] : [];
  const mensajes = lista.flatMap((r) => {
    const s = r && typeof r === 'object' ? (r as { ErrorMessage?: { string?: unknown } }).ErrorMessage?.string : null;
    return Array.isArray(s) ? s : s != null ? [s] : [];
  }).filter((t): t is string => typeof t === 'string');
  return mensajes.length ? mensajes.slice(0, 100) : null;
}
