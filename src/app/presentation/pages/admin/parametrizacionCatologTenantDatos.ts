

/** Tipos, utilidades y piezas auxiliares de ParametrizacionCatologTenant, separados del componente. */
// ─────────────────────────────────────────────────────────────────
// TIPOS
// ─────────────────────────────────────────────────────────────────
export type HttpMethod  = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type FieldType   = 'text' | 'id' | 'json' | 'textarea' | 'boolean' | 'number';

export type EndpointSection =
  | 'catalogos'
  | 'nvl-global'
  | 'nvl-corporativo'
  | 'roles'
  | 'catalogo-corp'
  | 'reglas'
  | 'rutas'
  | 'dominios'
  | 'governance';

export type FieldSpec = {
  name: string; label: string; type: FieldType;
  required?: boolean; placeholder?: string; hint?: string;
  pathParam?: boolean; header?: boolean;
  readOnly?: boolean;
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
};

export type NvlGlobalItem = {
  iud?: string;
  _id?: string;
  nvlGeneracionGlobal?: string;
  /** Cuando viene del listado fusionado NVL padre + config hija */
  configNvlGlobalId?: string | null;
  nvl?: string | number;
  generation_tenant?: string;
  nombre?: string;
  descripcion?: string;
  orden?: number;
  securityPlatform?: boolean;
  secuencia?: number;
  estado?: boolean;
};

export type NvlModalState = {
  nvl: string;
  generation_tenant: string;
  nombre: string;
  descripcion: string;
};

export type NvlListEditState = {
  id: string;
  nvl: string;
  generation_tenant: string;
  nombre: string;
  descripcion: string;
};

export type NvlSequenceState = {
  key: string;
  current: number;
  next: number;
  exists: boolean;
  retryLimit: number;
  totalRegistros: number;
  registros: Array<{
    _id?: string;
    iud?: string;
    nvl?: string | number | null;
    generation_tenant?: string | null;
    nombre?: string | null;
    descripcion?: string | null;
    nvlGeneracionGlobal?: string | null;
    secuencia?: number | null;
    securityPlatform?: boolean;
    estado?: boolean;
    nivelPadreActivo?: boolean;
    nivelPadreFaltante?: boolean;
  }>;
};

// ─────────────────────────────────────────────────────────────────
// ESTILOS
// ─────────────────────────────────────────────────────────────────
export const METHOD_STYLE: Record<HttpMethod, string> = {
  GET:    'bg-info/10 text-info border-info/20',
  POST:   'bg-success/10 text-success border-success/20',
  PUT:    'bg-warning/10 text-warning border-warning/20',
  PATCH:  'bg-warning/10 text-warning border-warning/20',
  DELETE: 'bg-destructive/10 text-destructive border-destructive/20',
};

export const SECTION_COLOR: Record<EndpointSection, string> = {
  'catalogos':       'text-info',
  'nvl-global':      'text-info',
  'nvl-corporativo': 'text-success',
  'roles':           'text-info',
  'catalogo-corp':   'text-primary',
  'reglas':          'text-warning',
  'rutas':           'text-success',
  'dominios':        'text-warning',
  'governance':      'text-destructive',
};

export const SECTION_LABEL: Record<EndpointSection, string> = {
  'catalogos':       'Catalogos base',
  'nvl-global':      'NVL Jerarquia Global',
  'nvl-corporativo': 'NVL Jerarquia Corporativa',
  'roles':           'Roles del sistema',
  'catalogo-corp':   'Catalogos corporativos',
  'reglas':          'Reglas de seguridad',
  'rutas':           'Rutas y navegacion',
  'dominios':        'Dominios registrados',
  'governance':      'Gobernanza y limitadores',
};

export const SECTIONS: EndpointSection[] = [
  'catalogos', 'nvl-global', 'nvl-corporativo',
  'roles', 'catalogo-corp', 'reglas', 'rutas', 'dominios', 'governance',
];

export const EMPTY_NVL_MODAL: NvlModalState = {
  nvl: '',
  generation_tenant: '',
  nombre: '',
  descripcion: '',
};

export const EMPTY_NVL_LIST_EDIT: NvlListEditState = {
  id: '',
  nvl: '',
  generation_tenant: '',
  nombre: '',
  descripcion: '',
};

// ─────────────────────────────────────────────────────────────────
// ENDPOINTS — CATALOGOS BASE
// ─────────────────────────────────────────────────────────────────
export const EP_CATALOGOS: EndpointSpec[] = [
  {
    id: 'cat-tipo-comprador-crear', section: 'catalogos', method: 'POST',
    path: '/api/config/tenant/tipo/acceso/globales/roles',
    title: 'Crear tipo comprador',
    description: 'Crea un registro en tenantCompraRoles. Define los tipos de comprador disponibles en el flujo de tenant corporativo.',
    fields: [
      { name: 'tipo_comprador', label: 'Tipo comprador', type: 'text', required: true, placeholder: 'Ej: PREMIUM', hint: 'Nombre identificador del tipo de comprador. Se almacena en uppercase.' },
      { name: 'sigla',          label: 'Sigla',          type: 'text', required: true, placeholder: 'Ej: PRE',     hint: 'Abreviatura de 2-5 caracteres usada en listados compactos.' },
    ],
  },
  {
    id: 'cat-tipo-tenant-crear', section: 'catalogos', method: 'POST',
    path: '/api/config/tenant/tipo/acceso/usu/coporativa',
    title: 'Crear tipo tenant',
    description: 'Crea un registro en tipoAccesoTenant. Define las categorias de acceso disponibles al crear un tenant global.',
    fields: [
      { name: 'tipo_acceso_apis', label: 'Tipo acceso APIs', type: 'text', required: true, placeholder: 'Ej: API_FULL', hint: 'Clave interna del tipo de acceso. Se usa en el selector al crear tenants.' },
      { name: 'sigla',            label: 'Sigla',            type: 'text', required: true, placeholder: 'Ej: AF',       hint: 'Abreviatura de 2-5 caracteres.' },
    ],
  },
  {
    id: 'cat-tipo-tenant-listar', section: 'catalogos', method: 'GET',
    path: '/api/config/tenant/tipo/acceso/usu/coporativa',
    title: 'Listar tipos acceso tenant',
    description:
      'Lista registros en tipoAccesoTenant (tipo_acceso_apis, sigla, estado). Opcional en query: todos=true (incluye inactivos), estado=true|false.',
    fields: [],
  },
  {
    id: 'cat-contexto-crear', section: 'catalogos', method: 'POST',
    path: '/api/config/tenant/tipo/api/contexto',
    title: 'Crear contexto',
    description: 'Crea un contexto en contextoApiyVista. Los contextos clasifican las reglas de acceso (VISTA, MODULO, API_INTERNA).',
    fields: [
      { name: 'contexto', label: 'Contexto', type: 'text', required: true, placeholder: 'Ej: VISTA', hint: 'Nombre del contexto en uppercase. Se usa al crear reglas de seguridad.' },
    ],
  },
  {
    id: 'cat-contexto-listar', section: 'catalogos', method: 'GET',
    path: '/api/config/tenant/tipo/api/contexto',
    title: 'Listar contextos',
    description: 'Lista todos los contextos activos en contextoApiyVista.',
    fields: [],
  },
  {
    id: 'cat-selects-tenant-global', section: 'catalogos', method: 'GET',
    path: '/api/config/tenant/tipo/listar/globales/contexto/roles',
    title: 'Selects flujo tenant global',
    description: 'Retorna todos los selects necesarios para crear un tenant global: tipos de acceso, niveles de jerarquia, roles disponibles, corporativos y dominios.',
    fields: [],
  },
  {
    id: 'cat-selects-vistas-reglas', section: 'catalogos', method: 'GET',
    path: '/api/config/tenant/tipo/listar/vistas/contexto/roles',
    title: 'Selects vistas y reglas',
    description: 'Retorna vistas (rutaSeguridad), acciones y contextos disponibles para construir reglas de seguridad.',
    fields: [],
  },
  {
    id: 'cat-acciones-listar', section: 'catalogos', method: 'GET',
    path: '/api/seguridad/rutas/acciones',
    title: 'Listar acciones HTTP',
    description: 'Retorna el catalogo de acciones HTTP disponibles (GET, POST, PUT, DELETE, PATCH) del modelo acciones.',
    fields: [],
  },
];

// ─────────────────────────────────────────────────────────────────
// ENDPOINTS — NVL GLOBAL
// ─────────────────────────────────────────────────────────────────
export const EP_NVL_GLOBAL: EndpointSpec[] = [
  {
    id: 'nvlg-listar', section: 'nvl-global', method: 'GET',
    path: '/api/config/tenant/tipo/acceso/globales/jerarquia/roles',
    title: 'Listar niveles globales',
    description: 'Lista todos los niveles de jerarquia global (generacionGlobalNvlRoles). La secuencia visible sale de la parametrizacion hija generacionglobalnvlrolesconfigs.',
    fields: [],
  },
  {
    id: 'nvlg-crear', section: 'nvl-global', method: 'POST',
    path: '/api/config/tenant/tipo/acceso/globales/jerarquia/roles',
    title: 'Crear nivel global',
    description: 'Crea un nuevo escalon en la jerarquia global. nvl determina el poder (menor = mayor jerarquia). La parametrizacion avanzada del NVL se gestiona desde el modal Parametrizar.',
    picker: {
      listPath: '/api/config/tenant/tipo/acceso/globales/jerarquia/roles',
      label: 'Ver NVL globales existentes',
      displayFields: ['nvl', 'generation_tenant', 'nombre', 'orden', 'estado'],
      fillMap: { nvl: 'nvl', generation_tenant: 'generation_tenant', nombre: 'nombre', descripcion: 'descripcion', orden: 'orden' },
    },
    fields: [
      { name: 'nvl', label: 'Numero de nivel (nvl)', type: 'text', required: true, placeholder: 'Ej: 3', hint: 'Menor numero = mayor poder. Elige un NVL parametrizado en el listado o «Otro / nuevo nivel» y completa datos con Parametrizar (barra bajo el formulario).' },
      { name: 'generation_tenant', label: 'Clave interna', type: 'text', required: true, placeholder: 'Ej: TENANT-REGIONAL', hint: 'Clave tecnica en UPPERCASE. Ej: LIBRE, TENANT-GLOBAL, TENANT-CORPORATIVO.' },
      { name: 'nombre', label: 'Nombre visible', type: 'text', placeholder: 'Ej: REGIONAL', hint: 'Etiqueta en UPPERCASE que se muestra en la UI al crear tenants.' },
      { name: 'descripcion', label: 'Descripcion', type: 'text', placeholder: 'Ej: Administrador regional', hint: 'Texto explicativo visible en formularios y tooltips.' },
      { name: 'orden', label: 'Secuencia de NVL registrados', type: 'number', placeholder: 'Calculada por contador', hint: 'Este numero sale de la parametrizacion hija generacionglobalnvlrolesconfigs.', readOnly: true },
      { name: 'securityPlatform', label: 'Acceso libre (securityPlatform)', type: 'boolean', hint: 'Este estado se envía desde el formulario padre a la parametrización hija del nivel global.' },
    ],
  },
  {
    id: 'nvlg-modificar', section: 'nvl-global', method: 'PUT',
    path: '/api/config/tenant/tipo/acceso/globales/jerarquia/roles/:id',
    title: 'Modificar nivel global',
    description: 'Actualiza campos del catalogo base de un nivel global. La parametrizacion avanzada del NVL se administra aparte para no mezclar responsabilidades.',
    picker: {
      listPath: '/api/config/tenant/tipo/acceso/globales/jerarquia/roles',
      label: 'Cargar NVL global existente',
      displayFields: ['nvl', 'generation_tenant', 'nombre', 'orden', 'estado'],
      fillMap: { iud: 'id', _id: 'id', nvl: 'nvl', generation_tenant: 'generation_tenant', nombre: 'nombre', descripcion: 'descripcion', orden: 'orden' },
    },
    fields: [
      { name: 'id', label: 'ID del nivel', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId del nivel', hint: 'Obtenlo desde Listar niveles globales.' },
      { name: 'nombre', label: 'Nombre visible', type: 'text', placeholder: 'Ej: SUPER ADMIN' },
      { name: 'descripcion', label: 'Descripcion', type: 'text', placeholder: 'Ej: Nivel raiz con acceso total' },
      { name: 'orden', label: 'Secuencia de NVL registrados', type: 'number', placeholder: 'Ej: 0', readOnly: true },
    ],
  },
  {
    id: 'nvlg-desactivar', section: 'nvl-global', method: 'DELETE',
    path: '/api/config/tenant/tipo/acceso/globales/jerarquia/roles/:id',
    title: 'Desactivar nivel global',
    description: 'Soft delete del nivel global. El registro persiste en DB. Tenants que lo referencian no se ven afectados.',
    picker: {
      listPath: '/api/config/tenant/tipo/acceso/globales/jerarquia/roles',
      label: 'Seleccionar NVL global a desactivar',
      displayFields: ['nvl', 'generation_tenant', 'nombre', 'estado'],
      fillMap: { iud: 'id', _id: 'id' },
    },
    fields: [
      { name: 'id', label: 'ID del nivel', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId del nivel', hint: 'Obtenlo desde Listar niveles globales.' },
    ],
  },
  {
    id: 'nvlg-param-listar', section: 'nvl-global', method: 'GET',
    path: '/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion',
    title: 'Listar parametrizacion NVL global',
    description: 'Lista la parametrizacion hija del catalogo NVL global. Aqui vive securityPlatform por cada nivel global padre creado.',
    fields: [],
  },
  {
    id: 'nvlg-param-modificar', section: 'nvl-global', method: 'PUT',
    path: '/api/config/tenant/tipo/acceso/globales/jerarquia/roles/parametrizacion/:id',
    title: 'Modificar parametrizacion NVL global',
    description: 'Actualiza la parametrizacion hija de un nivel global ya creado sin tocar el catalogo padre.',
    fields: [
      { name: 'id', label: 'ID parametrizacion', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId de la parametrizacion' },
      { name: 'securityPlatform', label: 'Acceso libre (securityPlatform)', type: 'boolean' },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────
// ENDPOINTS — NVL CORPORATIVO
// ─────────────────────────────────────────────────────────────────
export const EP_NVL_CORP: EndpointSpec[] = [
  {
    id: 'nvlc-listar', section: 'nvl-corporativo', method: 'GET',
    path: '/api/config/permisos/corporativo/listar/nvl/corporativo',
    title: 'Listar niveles corporativos',
    description: 'Lista los niveles corporativos del tenant autenticado (nvlPermisosCorpo). Incluye nombre, nvlGeneracion, securityPlatform y acciones permitidas.',
    fields: [],
  },
  {
    id: 'nvlc-listar-global', section: 'nvl-corporativo', method: 'GET',
    path: '/api/config/permisos/corporativo/listar/nvl/global',
    title: 'Listar niveles de scope global',
    description: 'Lista nvlPermisosCorpo de scope global (sin tenantCorporativo asignado).',
    fields: [],
  },
  {
    id: 'nvlc-crear', section: 'nvl-corporativo', method: 'POST',
    path: '/api/config/permisos/corporativo/crear/tenant/nvl/corporativo',
    title: 'Crear nivel corporativo',
    description: 'Crea un nivel en el catalogo corporativo del tenant autenticado. nvlGeneracion controla la capacidad de crear sub-corporativos.',
    picker: {
      listPath: '/api/config/permisos/corporativo/listar/nvl/corporativo',
      label: 'Ver NVL corporativos existentes',
      displayFields: ['nombre', 'nvlGeneracion', 'securityPlatform', 'estado'],
      fillMap: { nombre: 'nombre', descripcion: 'descripcion', orden: 'orden', nvlGeneracion: 'nvlGeneracion', securityPlatform: 'securityPlatform', heredarPermisos: 'heredarPermisos' },
    },
    fields: [
      { name: 'nombre', label: 'Nombre del nivel', type: 'text', required: true, placeholder: 'Ej: BODEGA', hint: 'UPPERCASE. Ej: ADMIN_CORPORATIVO, BODEGA, OPERADOR. Unico por tenantGlobal.' },
      { name: 'descripcion', label: 'Descripcion', type: 'text', placeholder: 'Ej: Encargado de inventario' },
      { name: 'orden', label: 'Orden en listas', type: 'number', placeholder: 'Ej: 2' },
      { name: 'nvlGeneracion', label: 'Capacidad de crear sub-tenants', type: 'number', required: true, placeholder: 'Ej: 0', hint: '0 = no crea hijos. 1 = puede crear 1 nivel. -1 = ilimitado.' },
      { name: 'securityPlatform', label: 'Acceso libre (securityPlatform)', type: 'boolean', hint: 'true = bypass jerarquico corporativo. Normalmente solo el nivel ADMIN raiz.' },
      { name: 'heredarPermisos', label: 'Hereda permisos hacia abajo', type: 'boolean', hint: 'true = propaga permisos automaticamente a sub-tenants corporativos.' },
      { name: 'tenantGlobal', label: 'tenantGlobal (ObjectId)', type: 'id', required: true, placeholder: 'ObjectId del tenantGlobal', hint: 'Cada tenantGlobal tiene su propio catalogo de NVL corporativos.' },
    ],
  },
  {
    id: 'nvlc-modificar', section: 'nvl-corporativo', method: 'PUT',
    path: '/api/config/permisos/corporativo/modificar/nvl/corporativo/:id',
    title: 'Modificar nivel corporativo',
    description: 'Actualiza campos de un nivel corporativo existente.',
    picker: {
      listPath: '/api/config/permisos/corporativo/listar/nvl/corporativo',
      label: 'Cargar NVL corporativo existente',
      displayFields: ['nombre', 'nvlGeneracion', 'securityPlatform', 'heredarPermisos', 'estado'],
      fillMap: { iud: 'id', _id: 'id', nombre: 'nombre', descripcion: 'descripcion', orden: 'orden', nvlGeneracion: 'nvlGeneracion', securityPlatform: 'securityPlatform', heredarPermisos: 'heredarPermisos' },
    },
    fields: [
      { name: 'id', label: 'ID del nivel corporativo', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId del nivel', hint: 'Obtenlo desde Listar niveles corporativos.' },
      { name: 'nombre', label: 'Nombre del nivel', type: 'text', placeholder: 'Ej: SUPERVISOR' },
      { name: 'descripcion', label: 'Descripcion', type: 'text', placeholder: 'Ej: Supervisa operaciones' },
      { name: 'orden', label: 'Orden en listas', type: 'number', placeholder: 'Ej: 1' },
      { name: 'nvlGeneracion', label: 'Capacidad de crear sub-tenants', type: 'number', placeholder: 'Ej: 0', hint: '0 = no crea hijos. 1 = 1 nivel. -1 = ilimitado.' },
      { name: 'securityPlatform', label: 'Acceso libre', type: 'boolean' },
      { name: 'heredarPermisos', label: 'Hereda permisos hacia abajo', type: 'boolean' },
    ],
  },
  {
    id: 'nvlc-desactivar', section: 'nvl-corporativo', method: 'DELETE',
    path: '/api/config/permisos/corporativo/desactivar/nvl/corporativo/:id',
    title: 'Desactivar nivel corporativo',
    description: 'Soft delete del nivel corporativo. Los tenantCorporativo que lo referencian no se ven afectados.',
    picker: {
      listPath: '/api/config/permisos/corporativo/listar/nvl/corporativo',
      label: 'Seleccionar NVL corporativo a desactivar',
      displayFields: ['nombre', 'nvlGeneracion', 'estado'],
      fillMap: { iud: 'id', _id: 'id' },
    },
    fields: [
      { name: 'id', label: 'ID del nivel corporativo', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId del nivel', hint: 'Obtenlo desde Listar niveles corporativos.' },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────
// ENDPOINTS — ROLES DEL SISTEMA
// ─────────────────────────────────────────────────────────────────
export const EP_ROLES: EndpointSpec[] = [
  {
    id: 'roles-globales-listar', section: 'roles', method: 'GET',
    path: '/api/seguridad/roles-globales',
    title: 'Listar catálogo de roles globales',
    description: 'Lista la jerarquía de roles globales ordenada por nivel y rol padre.',
    fields: [],
  },
  {
    id: 'roles-globales-crear', section: 'roles', method: 'POST',
    path: '/api/seguridad/roles-globales',
    title: 'Crear rol global jerárquico',
    description: 'Crea una definición de rol global con nivel, alcance y relación padre.',
    fields: [
      { name: 'codigo', label: 'Código', type: 'text', required: true, placeholder: 'Ej: ADMIN_TG' },
      { name: 'nombre', label: 'Nombre', type: 'text', required: true, placeholder: 'Ej: ADMIN' },
      { name: 'descripcion', label: 'Descripción', type: 'textarea', placeholder: 'Responsabilidad del rol' },
      { name: 'tipoAlcance', label: 'Tipo de alcance', type: 'text', required: true, placeholder: 'TENANT_GLOBAL', hint: 'SISTEMA, TENANT_SUPER_ADMIN, TENANT_GLOBAL, TENANT_CORPORATIVO o USUARIO.' },
      { name: 'nivel', label: 'Nivel jerárquico', type: 'number', required: true, placeholder: '2' },
      { name: 'rolPadre', label: 'ID del rol padre', type: 'id', placeholder: 'ObjectId; vacío únicamente para SISTEMA' },
      { name: 'esSistema', label: 'Es rol de sistema', type: 'boolean' },
      { name: 'asignable', label: 'Es asignable', type: 'boolean' },
      { name: 'estado', label: 'Estado activo', type: 'boolean' },
    ],
  },
  {
    id: 'roles-globales-actualizar', section: 'roles', method: 'PUT',
    path: '/api/seguridad/roles-globales/:id',
    title: 'Modificar rol global jerárquico',
    description: 'Actualiza la definición y valida que no se produzcan ciclos o niveles inválidos.',
    fields: [
      { name: 'id', label: 'ID del rol global', type: 'id', required: true, pathParam: true },
      { name: 'codigo', label: 'Código', type: 'text', required: true },
      { name: 'nombre', label: 'Nombre', type: 'text', required: true },
      { name: 'descripcion', label: 'Descripción', type: 'textarea' },
      { name: 'tipoAlcance', label: 'Tipo de alcance', type: 'text', required: true },
      { name: 'nivel', label: 'Nivel jerárquico', type: 'number', required: true },
      { name: 'rolPadre', label: 'ID del rol padre', type: 'id' },
      { name: 'esSistema', label: 'Es rol de sistema', type: 'boolean' },
      { name: 'asignable', label: 'Es asignable', type: 'boolean' },
      { name: 'estado', label: 'Estado activo', type: 'boolean' },
    ],
  },
  {
    id: 'roles-globales-eliminar', section: 'roles', method: 'DELETE',
    path: '/api/seguridad/roles-globales/:id',
    title: 'Eliminar rol global jerárquico',
    description: 'Elimina un rol sin hijos. Los roles de sistema están protegidos.',
    fields: [
      { name: 'id', label: 'ID del rol global', type: 'id', required: true, pathParam: true },
    ],
  },
  {
    id: 'roles-listar', section: 'roles', method: 'GET',
    path: '/api/seguridad/roles/admin',
    title: 'Listar roles admin',
    description: 'Lista todos los roles del sistema (coleccion roles) con su contexto de tenant.',
    fields: [],
  },
  {
    id: 'roles-crear', section: 'roles', method: 'POST',
    path: '/api/seguridad/roles/admin',
    title: 'Crear rol admin',
    description: 'Crea un nuevo rol en el sistema. El rol se vincula al tenant del usuario autenticado segun su scope JWT.',
    fields: [
      { name: 'rol', label: 'Nombre del rol', type: 'text', required: true, placeholder: 'Ej: ADMIN_VENTAS', hint: 'Nombre identificador del rol en UPPERCASE. Unico dentro del mismo tenant.' },
      { name: 'tenantSuperAdmin', label: 'tenantSuperAdmin (ObjectId)', type: 'id', placeholder: 'ObjectId del super admin', hint: 'Solo si el rol pertenece al nivel super admin. Opcional segun scope.' },
      { name: 'tenantGlobal', label: 'tenantGlobal (ObjectId)', type: 'id', placeholder: 'ObjectId del tenant global', hint: 'Solo si el rol pertenece a un tenant global.' },
      { name: 'tenantCorporativo', label: 'tenantCorporativo (ObjectId)', type: 'id', placeholder: 'ObjectId del corporativo', hint: 'Solo si el rol pertenece a un tenant corporativo.' },
    ],
  },
  {
    id: 'roles-actualizar', section: 'roles', method: 'PUT',
    path: '/api/seguridad/actualizar/roles/admin/:id',
    title: 'Actualizar rol admin',
    description: 'Actualiza el nombre u otros campos de un rol existente.',
    fields: [
      { name: 'id', label: 'ID del rol', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId del rol', hint: 'Obtenlo desde Listar roles admin.' },
      { name: 'rol', label: 'Nuevo nombre del rol', type: 'text', placeholder: 'Ej: SUPERVISOR_VENTAS', hint: 'Nuevo nombre en UPPERCASE.' },
    ],
  },
  {
    id: 'roles-desactivar', section: 'roles', method: 'DELETE',
    path: '/api/seguridad/roles/admin/:id',
    title: 'Desactivar rol admin',
    description: 'Soft delete del rol. El registro persiste en DB con estado=false.',
    fields: [
      { name: 'id', label: 'ID del rol', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId del rol', hint: 'Obtenlo desde Listar roles admin.' },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────
// ENDPOINTS — CATALOGOS CORPORATIVOS
// ─────────────────────────────────────────────────────────────────
export const EP_CATALOGO_CORP: EndpointSpec[] = [
  {
    id: 'cc-catalogo-listar', section: 'catalogo-corp', method: 'GET',
    path: '/api/config/permisos/corporativo/listar/catalogo/tenant/corporativo',
    title: 'Listar catalogo tipo comprador corporativo',
    description: 'Lista los catalogos de tipo comprador corporativo (tenantCompraRolesCorporativo) del tenant autenticado.',
    fields: [],
  },
  {
    id: 'cc-catalogo-crear', section: 'catalogo-corp', method: 'POST',
    path: '/api/config/permisos/corporativo/guardar/catologo/tenant/corporativo',
    title: 'Crear catalogo tipo comprador corporativo',
    description: 'Crea un nuevo catalogo de tipo comprador en el scope corporativo. Define los tipos de compradores disponibles dentro del corporativo.',
    fields: [
      { name: 'tipo_comprador', label: 'Tipo comprador', type: 'text', required: true, placeholder: 'Ej: CLIENTE_DIRECTO', hint: 'Nombre del tipo de comprador en UPPERCASE. Unico dentro del mismo tenantGlobal.' },
      { name: 'sigla', label: 'Sigla', type: 'text', required: true, placeholder: 'Ej: CD', hint: 'Abreviatura de 2-5 caracteres.' },
      { name: 'esDefault', label: 'Es tipo por defecto', type: 'boolean', hint: 'Si true, este tipo se asigna automaticamente cuando no se especifica uno.' },
    ],
  },
  {
    id: 'cc-catalogo-modificar', section: 'catalogo-corp', method: 'PUT',
    path: '/api/config/permisos/corporativo/modificar/catalogo/tenant/corporativo/:id',
    title: 'Modificar catalogo tipo comprador corporativo',
    description: 'Actualiza campos de un catalogo de tipo comprador corporativo.',
    fields: [
      { name: 'id', label: 'ID del catalogo', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId del catalogo', hint: 'Obtenlo desde Listar catalogo tipo comprador corporativo.' },
      { name: 'tipo_comprador', label: 'Tipo comprador', type: 'text', placeholder: 'Ej: DISTRIBUIDOR' },
      { name: 'sigla', label: 'Sigla', type: 'text', placeholder: 'Ej: DIS' },
      { name: 'esDefault', label: 'Es tipo por defecto', type: 'boolean' },
    ],
  },
  {
    id: 'cc-catalogo-desactivar', section: 'catalogo-corp', method: 'DELETE',
    path: '/api/config/permisos/corporativo/desactivar/catalogo/tenant/corporativo/:id',
    title: 'Desactivar catalogo tipo comprador corporativo',
    description: 'Soft delete del catalogo de tipo comprador corporativo.',
    fields: [
      { name: 'id', label: 'ID del catalogo', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId del catalogo', hint: 'Obtenlo desde Listar catalogo tipo comprador corporativo.' },
    ],
  },
  {
    id: 'cc-roles-corp-listar', section: 'catalogo-corp', method: 'GET',
    path: '/api/config/permisos/corporativo/listar/roles/tenant/corporativo',
    title: 'Listar roles corporativos',
    description: 'Lista los roles corporativos (rolesCorporativos) del tenant corporativo autenticado con sus acciones asignadas.',
    fields: [],
  },
];

// ─────────────────────────────────────────────────────────────────
// ENDPOINTS — REGLAS DE SEGURIDAD
// ─────────────────────────────────────────────────────────────────
export const EP_REGLAS: EndpointSpec[] = [
  {
    id: 'reg-crear-global', section: 'reglas', method: 'POST',
    path: '/api/config/tenant/tipo/crear/globales/reglas/jerarquia/roles',
    title: 'Crear regla global',
    description: 'Crea una regla de seguridad global en la coleccion reglas. Vincula recurso + acciones + contexto + niveles de jerarquia.',
    fields: [
      { name: 'recurso', label: 'Recurso (ObjectId)', type: 'id', required: true, placeholder: 'ObjectId del recurso/ruta', hint: 'ID de la rutaSeguridad que esta regla protege.' },
      { name: 'generacionTenatGlobales', label: 'Generation Tenant (ObjectId)', type: 'id', required: true, placeholder: 'ObjectId del generation_tenant', hint: 'ID del nivel de generation_tenant al que aplica esta regla.' },
      { name: 'generacionGlovallNvlRoles', label: 'NVL Global (ObjectId)', type: 'id', required: true, placeholder: 'ObjectId del nvlGlobal', hint: 'ID del nivel jerarquico global (generacionGlobalNvlRoles) al que se aplica.' },
      { name: 'generacionCoporativolNvlRoles', label: 'NVL Corporativo (ObjectId)', type: 'id', placeholder: 'ObjectId del nvlCorporativo', hint: 'ID del nivel corporativo (nvlPermisosCorpo) si la regla aplica a nivel corporativo.' },
      { name: 'accionesUsu', label: 'Acciones (array de ObjectIds JSON)', type: 'textarea', placeholder: '["id1","id2"]', hint: 'Array JSON de IDs de acciones permitidas (coleccion acciones). Obtenlos desde Listar acciones HTTP.' },
      { name: 'contextoDefi', label: 'Contexto (ObjectId)', type: 'id', placeholder: 'ObjectId del contexto', hint: 'ID del contexto (contextoApiyVista) al que pertenece la regla.' },
      { name: 'securityPlatform', label: 'Security Platform', type: 'boolean', hint: 'true = esta regla otorga acceso libre al recurso sin restriccion jerarquica.' },
    ],
  },
  {
    id: 'reg-actualizar-global', section: 'reglas', method: 'PUT',
    path: '/api/config/tenant/tipo/actualizar/globales/reglas/jerarquia',
    title: 'Actualizar regla global',
    description: 'Actualiza una regla global existente. Requiere el ID como campo adicional.',
    fields: [
      { name: 'reglaId', label: 'ID de la regla', type: 'id', required: true, placeholder: 'ObjectId de la regla', hint: 'ID de la regla a actualizar. Obtenlo desde Listar selects flujo tenant global.' },
      { name: 'accionesUsu', label: 'Acciones (array JSON)', type: 'textarea', placeholder: '["id1","id2"]', hint: 'Nuevo array de IDs de acciones permitidas.' },
      { name: 'contextoDefi', label: 'Contexto (ObjectId)', type: 'id', placeholder: 'ObjectId del contexto' },
      { name: 'securityPlatform', label: 'Security Platform', type: 'boolean' },
    ],
  },
  {
    id: 'reg-desactivar-global', section: 'reglas', method: 'DELETE',
    path: '/api/config/tenant/tipo/desactivar/globales/reglas/jerarquia',
    title: 'Desactivar regla global',
    description: 'Soft delete de una regla global (estado: false).',
    fields: [
      { name: 'reglaId', label: 'ID de la regla', type: 'id', required: true, placeholder: 'ObjectId de la regla', hint: 'ID de la regla a desactivar.' },
    ],
  },
  {
    id: 'reg-crear-dios', section: 'reglas', method: 'POST',
    path: '/api/config/tenant/tipo/crear/dios/reglas/jerarquia/roles',
    title: 'Crear regla DIOS (NVL 0)',
    description: 'Crea una regla especial para el nivel DIOS (NVL 0) con acceso libre. Requiere el ID del nvlGlobal de nivel 0.',
    fields: [
      { name: 'nvlGlobalId', label: 'ID NVL Global DIOS', type: 'id', required: true, placeholder: 'ObjectId del nvlGlobal NVL 0', hint: 'ID del nivel global de NVL 0 (DIOS/LIBRE). Obtenlo desde Listar niveles globales.' },
    ],
  },
  {
    id: 'reg-actualizar-dios', section: 'reglas', method: 'PUT',
    path: '/api/config/tenant/tipo/actualizar/dios/reglas/jerarquia/roles',
    title: 'Actualizar regla DIOS',
    description: 'Actualiza la regla de nivel DIOS.',
    fields: [
      { name: 'nvlGlobalId', label: 'ID NVL Global DIOS', type: 'id', required: true, placeholder: 'ObjectId del nvlGlobal NVL 0', hint: 'ID del nivel global de NVL 0.' },
      { name: 'accionesUsu', label: 'Acciones (array JSON)', type: 'textarea', placeholder: '["id1","id2"]', hint: 'Array de IDs de acciones.' },
      { name: 'securityPlatform', label: 'Security Platform', type: 'boolean' },
    ],
  },
  {
    id: 'reg-crear-corporativo', section: 'reglas', method: 'POST',
    path: '/api/config/tenant/tipo/crear/globales/corporativo/jerarquia/roles',
    title: 'Crear regla corporativa global',
    description: 'Crea una regla global que aplica al nivel corporativo. Vincula el nvlCorporativo con acciones y contextos.',
    fields: [
      { name: 'generacionCoporativolNvlRoles', label: 'NVL Corporativo (ObjectId)', type: 'id', required: true, placeholder: 'ObjectId del nvlCorporativo', hint: 'ID del nivel corporativo (nvlPermisosCorpo) al que aplica la regla.' },
      { name: 'accionesUsu', label: 'Acciones (array JSON)', type: 'textarea', placeholder: '["id1","id2"]', hint: 'Array de IDs de acciones (coleccion acciones).' },
      { name: 'contextoDefi', label: 'Contexto (ObjectId)', type: 'id', placeholder: 'ObjectId del contexto' },
      { name: 'securityPlatform', label: 'Security Platform', type: 'boolean' },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────
// ENDPOINTS — RUTAS Y NAVEGACION
// ─────────────────────────────────────────────────────────────────
export const EP_RUTAS: EndpointSpec[] = [
  {
    id: 'rut-listar-admin', section: 'rutas', method: 'GET',
    path: '/api/seguridad/rutas/listarRutas/admin',
    title: 'Listar todas las rutas (admin)',
    description: 'Lista todas las rutas del sistema (RutaSeguridad) con todos sus campos. Solo accesible por administradores.',
    fields: [],
  },
  {
    id: 'rut-listar-arbol', section: 'rutas', method: 'GET',
    path: '/api/seguridad/rutas/listarRutas/arbol/admin',
    title: 'Listar rutas en arbol',
    description: 'Lista las rutas organizadas en estructura jerarquica de arbol (padres + hijos).',
    fields: [],
  },
  {
    id: 'rut-modificar', section: 'rutas', method: 'PUT',
    path: '/api/seguridad/rutas/modificar/:id',
    title: 'Modificar ruta',
    description: 'Actualiza los campos configurables de una rutaSeguridad existente (sidebar, navbar, orden, etc.).',
    fields: [
      { name: 'id', label: 'ID de la ruta', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId de la ruta', hint: 'Obtenlo desde Listar todas las rutas.' },
      { name: 'mostrarEnSidebar', label: 'Mostrar en sidebar', type: 'boolean', hint: 'true = la ruta aparece en el menu lateral de la aplicacion.' },
      { name: 'mostrarEnNavbarPublico', label: 'Mostrar en navbar publico', type: 'boolean', hint: 'true = la ruta aparece en la barra de navegacion publica.' },
      { name: 'mostrarEnMenuUsuario', label: 'Mostrar en menu usuario', type: 'boolean', hint: 'true = aparece en el menu desplegable del perfil de usuario.' },
      { name: 'tiquetaNavb', label: 'Etiqueta en navbar', type: 'text', placeholder: 'Ej: Inicio', hint: 'Texto a mostrar en la barra de navegacion.' },
      { name: 'menuUsuarioLabel', label: 'Etiqueta menu usuario', type: 'text', placeholder: 'Ej: Mi perfil', hint: 'Texto a mostrar en el menu del usuario.' },
      { name: 'menuUsuarioOrder', label: 'Orden en menu usuario', type: 'number', placeholder: 'Ej: 1', hint: 'Posicion dentro del menu de usuario. Menor = primero.' },
      { name: 'order', label: 'Orden general', type: 'number', placeholder: 'Ej: 5', hint: 'Orden de aparicion en listas y sidebars.' },
    ],
  },
  {
    id: 'rut-estado', section: 'rutas', method: 'PUT',
    path: '/api/seguridad/rutas/modificar/estados/:id',
    title: 'Cambiar estado de ruta',
    description: 'Activa o desactiva una ruta del sistema.',
    fields: [
      { name: 'id', label: 'ID de la ruta', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId de la ruta' },
      { name: 'estadoRuta', label: 'Estado de la ruta', type: 'boolean', required: true, hint: 'true = activa. false = inactiva (no aparece en ninguna navegacion).' },
    ],
  },
  {
    id: 'rut-desactivar', section: 'rutas', method: 'DELETE',
    path: '/api/seguridad/rutas/inactivo/sistema/:id',
    title: 'Desactivar ruta del sistema',
    description: 'Soft delete de una ruta del sistema.',
    fields: [
      { name: 'id', label: 'ID de la ruta', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId de la ruta' },
    ],
  },
  {
    id: 'rut-tipos-nodo-listar', section: 'rutas', method: 'GET',
    path: '/api/seguridad/rutas/tipos-nodo',
    title: 'Listar tipos de nodo de ruta',
    description: 'Lista el catalogo TipoNodoRuta: MODULO, VISTA, ACCION y otros tipos de nodo de la jerarquia de rutas.',
    fields: [],
  },
  {
    id: 'rut-tipos-nodo-crear', section: 'rutas', method: 'POST',
    path: '/api/seguridad/rutas/tipos-nodo',
    title: 'Crear tipo de nodo de ruta',
    description: 'Crea un nuevo tipo de nodo en el catalogo TipoNodoRuta.',
    fields: [
      { name: 'codigo', label: 'Codigo', type: 'text', required: true, placeholder: 'Ej: MODULO', hint: 'Clave identificadora en UPPERCASE. Ej: MODULO, VISTA, ACCION.' },
      { name: 'nombre', label: 'Nombre', type: 'text', required: true, placeholder: 'Ej: Modulo del sistema', hint: 'Nombre descriptivo del tipo de nodo.' },
      { name: 'descripcion', label: 'Descripcion', type: 'text', placeholder: 'Ej: Agrupa vistas de un dominio funcional' },
      { name: 'order', label: 'Orden', type: 'number', placeholder: 'Ej: 1' },
    ],
  },
  {
    id: 'rut-tipos-nodo-modificar', section: 'rutas', method: 'PUT',
    path: '/api/seguridad/rutas/tipos-nodo/:id',
    title: 'Modificar tipo de nodo de ruta',
    description: 'Actualiza un tipo de nodo del catalogo TipoNodoRuta.',
    fields: [
      { name: 'id', label: 'ID del tipo de nodo', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId del tipo de nodo', hint: 'Obtenlo desde Listar tipos de nodo.' },
      { name: 'nombre', label: 'Nombre', type: 'text', placeholder: 'Nuevo nombre' },
      { name: 'descripcion', label: 'Descripcion', type: 'text', placeholder: 'Nueva descripcion' },
      { name: 'order', label: 'Orden', type: 'number', placeholder: 'Ej: 2' },
    ],
  },
  {
    id: 'rut-acceso-listar', section: 'rutas', method: 'GET',
    path: '/api/seguridad/rutas/listarTiposRutas/admin',
    title: 'Listar tipos de acceso de ruta',
    description: 'Lista los tipos de acceso (AccesoSeguridad): PUBLIC, PRIVATE, HYBRID y sus layouts asociados.',
    fields: [],
  },
  {
    id: 'rut-acceso-crear', section: 'rutas', method: 'POST',
    path: '/api/seguridad/rutas/parametrizacion/permisos',
    title: 'Crear tipo de acceso de ruta',
    description: 'Crea un nuevo tipo de acceso en AccesoSeguridad. Define si las rutas son publicas o privadas y el layout que usan.',
    fields: [
      { name: 'accessType', label: 'Tipo de acceso', type: 'text', required: true, placeholder: 'Ej: PRIVATE', hint: 'Clave del tipo de acceso. Ej: PUBLIC, PRIVATE, HYBRID.' },
      { name: 'layout', label: 'Layout principal', type: 'text', placeholder: 'Ej: DashboardLayout', hint: 'Nombre del componente de layout que usan las rutas de este tipo.' },
    ],
  },
  {
    id: 'rut-acceso-modificar', section: 'rutas', method: 'PUT',
    path: '/api/seguridad/rutas/parametrizacion/permisos/:id',
    title: 'Modificar tipo de acceso de ruta',
    description: 'Actualiza un tipo de acceso existente.',
    fields: [
      { name: 'id', label: 'ID del tipo de acceso', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId del tipo de acceso', hint: 'Obtenlo desde Listar tipos de acceso.' },
      { name: 'accessType', label: 'Tipo de acceso', type: 'text', placeholder: 'Ej: HYBRID' },
      { name: 'layout', label: 'Layout principal', type: 'text', placeholder: 'Ej: PublicLayout' },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────
// ENDPOINTS — DOMINIOS REGISTRADOS
// ─────────────────────────────────────────────────────────────────
export const EP_DOMINIOS: EndpointSpec[] = [
  {
    id: 'dom-listar', section: 'dominios', method: 'GET',
    path: '/api/seguridad/listar/dominios',
    title: 'Listar dominios',
    description: 'Lista todos los dominios registrados (apisDominio) con su estado y proveedor.',
    fields: [],
  },
  {
    id: 'dom-crear', section: 'dominios', method: 'POST',
    path: '/api/seguridad/dominio',
    title: 'Crear dominio',
    description: 'Registra un nuevo dominio/URL en el catalogo apisDominio. Se usa para vincular tenants con dominios externos.',
    fields: [
      { name: 'etiquetas', label: 'Etiqueta', type: 'text', required: true, placeholder: 'Ej: tienda-principal', hint: 'Identificador amigable del dominio. Se usa en listados y selects.' },
      { name: 'dominio', label: 'URL del dominio', type: 'text', required: true, placeholder: 'Ej: https://tienda.ejemplo.com', hint: 'URL completa del dominio incluyendo protocolo.' },
      { name: 'proovedor', label: 'Proveedor', type: 'text', placeholder: 'Ej: AWS, GCP, NETLIFY', hint: 'Proveedor de hosting o CDN del dominio.' },
    ],
  },
  {
    id: 'dom-actualizar', section: 'dominios', method: 'PATCH',
    path: '/api/seguridad/dominio/:id',
    title: 'Actualizar dominio',
    description: 'Selecciona un dominio registrado para actualizar su etiqueta, URL, proveedor y estado.',
    fields: [
      { name: 'id', label: 'Dominio registrado', type: 'text', required: true, pathParam: true, hint: 'Selecciona un dominio para cargar su etiqueta, URL, proveedor y estado actuales.' },
      { name: 'etiquetas', label: 'Etiqueta', type: 'text', placeholder: 'Nueva etiqueta' },
      { name: 'dominio', label: 'URL del dominio', type: 'text', placeholder: 'Nueva URL' },
      { name: 'proovedor', label: 'Proveedor', type: 'text', placeholder: 'Ej: AWS' },
      { name: 'estadoDominio', label: 'Estado del dominio', type: 'boolean', hint: 'true = dominio activo y disponible. false = inactivo.' },
    ],
  },
  {
    id: 'dom-eliminar', section: 'dominios', method: 'DELETE',
    path: '/api/seguridad/dominio/:id',
    title: 'Eliminar dominio',
    description: 'Elimina un dominio registrado del catalogo. Accion permanente — verifica dependencias antes de eliminar.',
    fields: [
      { name: 'id', label: 'ID del dominio', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId del dominio', hint: 'Obtenlo desde Listar dominios.' },
    ],
  },
];

// ─────────────────────────────────────────────────────────────────
// ENDPOINTS — GOBERNANZA Y LIMITADORES
// ─────────────────────────────────────────────────────────────────
export const EP_GOVERNANCE: EndpointSpec[] = [
  {
    id: 'gov-limitador-consultar', section: 'governance', method: 'GET',
    path: '/api/governance/parametrizacion/global/:tenantGlobalId',
    title: 'Consultar limitador de governance',
    description: 'Consulta los limites y restricciones configurados para un tenantGlobal especifico (coleccion limitadorDominio).',
    fields: [
      { name: 'tenantGlobalId', label: 'ID del tenant global', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId del tenantGlobal', hint: 'ID del tenantGlobal cuya parametrizacion deseas consultar.' },
    ],
  },
  {
    id: 'gov-limitador-configurar', section: 'governance', method: 'DELETE',
    path: '/api/governance/parametrizacion/global/:tenantGlobalId',
    title: 'Configurar limitador de governance',
    description: 'Crea o actualiza (upsert) la parametrizacion de limites para un tenantGlobal. Controla cuantos corporativos puede crear, permisos de auditoria, etc.',
    fields: [
      { name: 'tenantGlobalId', label: 'ID del tenant global', type: 'id', required: true, pathParam: true, placeholder: 'ObjectId del tenantGlobal', hint: 'ID del tenantGlobal al que aplicar los limites.' },
    ],
  },
  {
    id: 'gov-listar-tenant-global', section: 'governance', method: 'GET',
    path: '/api/config/tenant/tipo/listar/globales/contexto/roles',
    title: 'Selects completos de governance',
    description: 'Retorna todos los datos necesarios para el flujo de governance: tipos de acceso, niveles, roles, corporativos, dominios y limitadores activos.',
    fields: [],
  },
];

// ─────────────────────────────────────────────────────────────────
// COLECCION COMPLETA DE ENDPOINTS
// ─────────────────────────────────────────────────────────────────
export const ENDPOINTS: EndpointSpec[] = [
  ...EP_CATALOGOS,
  ...EP_NVL_GLOBAL,
  ...EP_NVL_CORP,
  ...EP_ROLES,
  ...EP_CATALOGO_CORP,
  ...EP_REGLAS,
  ...EP_RUTAS,
  ...EP_DOMINIOS,
  ...EP_GOVERNANCE,
];

// ─────────────────────────────────────────────────────────────────
// UTILS
// ─────────────────────────────────────────────────────────────────
export const parseMaybeJson = (rawValue: string): unknown => {
  const value = rawValue.trim();
  if (!value) return '';
  if (value.startsWith('[') || value.startsWith('{') || value === 'true' || value === 'false') {
    return JSON.parse(value);
  }
  return value;
};
