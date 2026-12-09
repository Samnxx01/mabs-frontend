/** Contratos de la consola corporativa, independientes de JSX/HTTP. */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'DELETE';

export type EndpointSection = 'corporativo' | 'permisos' | 'catalogos' | 'cargos';

export type EndpointActor = 'tenantSuperAdmin' | 'tenantGlobal' | 'ambos';

export type FieldType = 'text' | 'id' | 'json' | 'textarea';

export type FieldSpec = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  placeholder?: string;
  pathParam?: boolean;
  header?: boolean;
};

export type EndpointSpec = {
  id: string;
  section: EndpointSection;
  actor: EndpointActor;
  method: HttpMethod;
  path: string;
  title: string;
  description: string;
  fields: FieldSpec[];
};

export type GenericSelectOption = {
  id: string;
  label: string;
  rol?: string;
};
