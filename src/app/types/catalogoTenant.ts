/** Contrato del catálogo dinámico «Catálogo Tenant» (compartido por servicio y presentación). */

export type HttpMethod  = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type FieldType   = 'text' | 'id' | 'json' | 'textarea' | 'boolean' | 'number';

/** Código de sección; lo define el catálogo del backend. */
export type EndpointSection = string;

/** Tono de la paleta parametrizada (variables CSS de la app). */
export type TonoPaleta =
  | 'primary' | 'secondary' | 'accent' | 'button' | 'destructive' | 'success' | 'warning' | 'info' | 'muted';

export type FieldSpec = {
  name: string; label: string; type: FieldType;
  required?: boolean; placeholder?: string; hint?: string;
  pathParam?: boolean; header?: boolean;
  readOnly?: boolean;
  componente?: string;          // componente propio del campo (ver registroComponentes)
  requierePermiso?: boolean;    // solo editable por el super admin raíz
};

/** Comportamiento declarado por el registro; reemplaza la lógica atada a ids fijos. */
export type ComportamientoEndpoint = {
  ejecutor?: string; vistaRespuesta?: string; barra?: string; ayuda?: string;
  alAbrir?: string; alTerminar?: string; restringido?: string; textoBoton?: string;
};

// Configuracion del picker de entidades existentes
export type PickerConfig = {
  listPath: string;             // endpoint GET para listar registros existentes
  label: string;                // etiqueta del boton/panel
  displayFields: string[];      // campos a mostrar en cada fila del picker
  fillMap: Record<string, string>; // campo_respuesta → nombre_campo_formulario
};

export type EndpointSpec = {
  id: string; section: EndpointSection; method: HttpMethod;
  path: string; title: string; description: string; fields: FieldSpec[];
  picker?: PickerConfig;        // opcional: muestra panel de entidades existentes
  comportamiento?: ComportamientoEndpoint;
  orden?: number; estado?: boolean;
};

export type SeccionCatalogo = {
  id: EndpointSection; label: string; tono: TonoPaleta;
  icono: string;                // nombre del icono (ver estilosCatalogo)
  orden: number; estado?: boolean;
};

export type MetodoCatalogo = { codigo: HttpMethod; tono: TonoPaleta; orden: number; estado?: boolean };

export type CatalogoTenant = {
  secciones: SeccionCatalogo[]; endpoints: EndpointSpec[]; metodos: MetodoCatalogo[];
  puedeGestionar: boolean;
};
