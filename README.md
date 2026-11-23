# MABS Frontend - Sistema de Comercio Electrónico

Este es el frontend del proyecto MABS, una aplicación web moderna para comercio electrónico especializada en productos de belleza y maquillaje. El proyecto está construido con React, TypeScript y Vite, utilizando un conjunto robusto de herramientas modernas para ofrecer una experiencia de usuario fluida y escalable.

## Patrón de arquitectura y responsabilidades del frontend

El proyecto usa React con una **arquitectura por capas**. En los módulos refactorizados se aplica separación entre vista y comportamiento mediante hooks de presentación: una organización similar a **MVVM**, donde el componente es la vista y el hook cumple el papel de modelo de presentación. Esta descripción se basa en el código del repositorio; no significa que todo el frontend ya cumpla el patrón ni que implemente Clean Architecture estricta.

```text
Componente de presentación → Hook de presentación → Servicio de dominio
                                                       ↓
                                               Adaptador HTTP → API backend
```

Los tipos y las transformaciones puras pueden compartirse entre consumidores. Un componente controlado, como `MembresiaRenovacionFields`, puede consumir una transformación pura del servicio directamente. Los servicios de dominio y los adaptadores HTTP están actualmente dentro de `src/app/services`; no existe una capa Repository uniforme en el frontend. La arquitectura del backend `Model → Repository → Service → Controller → Routes` se mantiene como una arquitectura distinta.

### Contrato de cada capa

| Capa | Responsabilidad | Debe delegar |
|---|---|---|
| Componentes y páginas (`presentation`) | Renderizar JSX, formato visual, condiciones de visibilidad y conectar eventos con acciones recibidas. | Reglas de negocio, validaciones de casos de uso, conversiones de unidades, construcción de payloads, HTTP y coordinación asíncrona. |
| Hooks de presentación (`hooks`) | Mantener estado React, efectos, cargas, errores visibles, confirmaciones, notificaciones y recarga por eventos realtime. | Validación de negocio, cálculos y persistencia a los servicios. No deben importar componentes desde `presentation`. |
| Servicios de dominio (`services`) | Validar casos de uso, preparar datos, normalizar respuestas y coordinar adaptadores. Pueden reutilizar otros servicios del dominio. | Estado React, JSX, apertura de diálogos y notificaciones a la capa de presentación. |
| Transformaciones puras del dominio | Convertir unidades, comparar cambios, construir formularios y resolver opciones legacy sin mutar las entradas. | HTTP y efectos de interfaz. |
| Adaptadores HTTP (`services`) | Definir rutas, métodos, cuerpos y acceso al cliente común `api.ts`. | Decisiones visuales y estado React. Las validaciones del caso de uso pertenecen al servicio de dominio. |
| Contratos y tipos | Definir estructuras compartidas sin depender de componentes. | Comportamiento de interfaz y llamadas de red. |

La responsabilidad se asigna **por dominio**, no por obligación de tener un servicio exclusivo para cada componente. Configuración y zona crítica comparten las consultas de membresías y monedas para evitar duplicación. Los controles reutilizables pueden manejar interacción visual local; eso no autoriza alojar reglas de negocio en ellos. Las validaciones y la visibilidad de permisos del frontend no sustituyen las verificaciones del backend.

### Trazabilidad de los archivos afectados por la refactorización

Rutas de presentación relativas a `src/app/presentation/pages/admin/ParametrizacionMembresia/`; las demás rutas son relativas a `src/app/`.

| Archivo afectado | Responsabilidad después del cambio | Dependencias y comportamiento delegado |
|---|---|---|
| `Configuracionmembresia.tsx` | Mostrar formularios, tabla, selectores y diálogos. | Consume `hooks/useConfiguracionMembresia.ts`. Las opciones y conversiones compartidas se resuelven en servicios. |
| `Gestionmonedas.tsx` | Mostrar monedas, contadores e interruptores. | Consume `hooks/useGestionMonedas.ts`; no consulta ni normaliza respuestas. |
| `Zonacritica.tsx` | Mostrar selecciones y confirmaciones de bajas. | Consume `hooks/useZonaCriticaMembresia.ts`; las operaciones se ejecutan después de la confirmación visual. |
| `comisiones/Comisiones.tsx` | Componer los widgets y conectar el filtro de búsqueda. | Consume `hooks/useComisionesMembresia.ts`. La decisión de alcance del actor se consulta al servicio. |
| `MembresiaRenovacionFields.tsx` | Mostrar un formulario controlado con `value` y `onChange`. | Delega la sugerencia de vigencia a `seleccionarTipoPagoRenovacion`; no persiste datos. |
| `hooks/useConfiguracionMembresia.ts` | Coordinar el estado de edición, acciones, carga de catálogos, realtime y mensajes. | Delega casos de uso a `membresiaConfiguracionService`, transformaciones a `membresiaEdicionService` y transporte a los adaptadores existentes. Conserva el control de solicitudes de edición para no aplicar detalles obsoletos. |
| `hooks/useGestionMonedas.ts` | Coordinar carga, inicialización, indicadores y feedback. | Consume `gestionmonedasService`; aplica los cambios de lista después de que la petición termina correctamente. |
| `hooks/useZonaCriticaMembresia.ts` | Mantener selecciones y estado de bajas; refrescar catálogos. | Reutiliza consultas de membresías y monedas; delega bajas al adaptador existente `zonacriticaService`. |
| `hooks/useComisionesMembresia.ts` | Mantener filtro y visibilidad del buscador. | Consume `comisionesService.puedeBuscarComisiones`; oculta la búsqueda si la consulta falla. |
| `services/admin/membresiaConfiguracionService.ts` | Ejecutar casos de uso de compra, alta, edición y catálogos. | Valida datos, verifica disponibilidad de sesión, prepara payloads y normaliza respuestas. Al editar devuelve `false` sin HTTP cuando no hay cambios; propaga errores a los hooks. |
| `services/admin/membresiaEdicionService.ts` | Concentrar transformaciones puras y contratos de edición/renovación. | Convierte centavos a pesos y días a horas, compara cambios, conserva opciones legacy y respeta vigencias manuales. No hace HTTP. |
| `services/admin/configuracionmembresiaService.ts` | Mantener el transporte de parametrización y adaptar opciones de pago. | Conserva los endpoints existentes y normaliza las variantes `tiposPago`, `tipos` e `items`. Los nombres antiguos `getApi` y similares se conservan por compatibilidad; no son el criterio para nombrar casos de uso nuevos. |
| `services/admin/gestionmonedasService.ts` | Consultar, inicializar y actualizar monedas; calcular resúmenes. | Normaliza el catálogo y produce actualizaciones inmutables. Conserva el contrato HTTP anterior. |
| `services/admin/comisionesService.ts` | Consultar el alcance del actor y resolver la visibilidad de búsqueda. | No depende de React ni muestra notificaciones. |
| `membresiaEdicion.ts` | Mantener compatibilidad con importaciones anteriores. | Reexporta `services/admin/membresiaEdicionService`; no contiene implementaciones de negocio. |

Segunda intervención: separación del dominio corporativo. Las rutas de componentes de esta tabla son relativas a `src/app/presentation/pages/admin/`.

| Archivo afectado | Responsabilidad después del cambio | Lógica delegada y comportamiento conservado |
|---|---|---|
| `SociedadesCorporativas.tsx` | Renderizar catálogo, formulario y acciones autorizadas. | Consume `useSociedadesCorporativas`; los permisos y etiquetas se resuelven con funciones puras del servicio de dominio. |
| `SectorIndustriaEmpresa.tsx` | Mostrar el sector seleccionado, perfiles y formulario. | Consume `useSectorIndustriaEmpresa`; no selecciona registros por jerarquía ni construye payloads. |
| `DireccionCorporativa.tsx` | Mostrar dirección, formulario y modal de actualización. | Consume `useDireccionCorporativa` y el formateador de departamentos; no consulta ni adapta respuestas. |
| `hooks/useSociedadesCorporativas.ts` | Coordinar estado, mensajes, confirmación de eliminación y recarga realtime. | Delega consultas, validación, edición y bajas a `sociedadesCorporativasDominioService`. |
| `hooks/useSectorIndustriaEmpresa.ts` | Coordinar formulario, modo de edición, confirmación y feedback. | Delega prioridad de registros, conversión de empleados y persistencia a `sectorIndustriaDominioService`. |
| `hooks/useDireccionCorporativa.ts` | Coordinar estado, efectos geográficos, guardado y modal. | Conserva la protección del borrador abierto ante recargas silenciosas. Delega relaciones y payloads a `direccionCorporativaDominioService`. |
| `services/admin/sociedadesCorporativasDominioService.ts` | Resolver catálogos, permisos, borrador, validación y persistencia. | Un permiso explícito prevalece sobre el fallback legacy de propiedad. Reutiliza el adaptador HTTP existente. |
| `services/admin/sectorIndustriaDominioService.ts` | Resolver sector editable, formularios y casos de uso. | Prioriza registro directo, luego jerarquía y luego propiedad. Conserva POST/PUT y bloquea bajas sin permiso o identificador. |
| `services/admin/direccionCorporativaDominioService.ts` | Adaptar relaciones, ubicaciones, etiquetas y altas/actualizaciones. | Soporta ids numéricos y texto; conserva país por defecto, relaciones legacy y nombres históricos. Excluye los ids auxiliares de la actualización. |
| `tests/corporativoDominio.test.mjs` | Proteger los contratos de negocio extraídos. | Verifica permisos denegados, prioridades, formatos legacy, ausencia de escrituras inválidas e inmutabilidad. |
| `tests/membresiaPresentacion.test.mjs` | Proteger las vistas migradas, incluidas las corporativas. | Impide reintroducir coordinación asíncrona, estado y efectos en sus componentes principales. |

Tercera intervención: Inventario y Gestión de Productos. Se separaron las dos páginas principales y las reglas indicadas abajo. Esta tabla describe lo extraído; no certifica que todos los modales y hooks auxiliares de esos dominios estén libres de lógica pendiente.

| Archivo o grupo afectado | Responsabilidad y motivo del cambio |
|---|---|
| `presentation/pages/admin/Inventario.tsx` | Renderizar pestañas, selectores, diálogos y estados de carga. Delega consultas y eventos a `hooks/useInventario.ts`. |
| `presentation/pages/admin/GestionProductos.tsx` | Renderizar catálogo y formularios. Delega guardado, selección asíncrona de media y estado a `hooks/useGestionProductos.ts`. |
| `hooks/useInventario.ts` | Coordinar estado, cargas, notificaciones, escáner y recarga realtime. Consume los servicios de cálculos, SKU, movimientos y formularios de catálogo. Conserva los bloqueos por comprobante mientras una operación está en curso. |
| `hooks/useGestionProductos.ts` | Coordinar filtros, formularios, diálogos, previews y feedback. Consume las transformaciones, validaciones comerciales y sincronización de media de los servicios nuevos. |
| `services/admin/gestionProductosDatosService.ts` | Definir `ProductRow`, adaptar relaciones legacy y preparar payloads. Excluye URLs blob/data de imágenes persistidas, conserva el precio comercial y agrega stock por SKU. |
| `services/admin/gestionProductosReglasService.ts` | Validar stock disponible, precio mínimo, límites de texto y valores de reglas de venta. Resuelve alcance de categorías, normaliza descuentos y limita las opciones de colores. No muestra notificaciones. |
| `services/admin/gestionProductosMediaService.ts` | Leer duración de videos, aplicar cupos y validar media: categoría hasta 10 segundos, producto hasta 30 segundos y un video. Persiste producto y después sincroniza media, eliminando antes de subir y conservando la selección de imagen principal. Libera las URLs de lectura de metadatos; el hook administra las URLs de previews. |
| `services/inventario/inventarioCalculosService.ts` | Calcular cantidades, valoración con/sin IVA, pendientes, subtotales y costo unitario. Conserva las fórmulas y redondeos anteriores; no escribe datos. |
| `services/inventario/inventarioSkuService.ts` | Normalizar el formulario de SKU, validar precio y longitud/unicidad del código de barras y evitar stock mínimo superior al Kardex al editar. Devuelve el payload sin mutar el formulario. |
| `services/inventario/inventarioMovimientosService.ts` | Validar traslados, documentos, líneas de comprobante y cantidades pendientes. Preparar los contratos de recepción, traslado, entrada y salida; delegar la escritura al adaptador existente. Los errores conservan las duraciones de aviso usadas por el hook. |
| `services/inventario/inventarioCatalogosFormService.ts` | Validar formularios de unidades, proveedores, bodegas y solicitudes de ajuste. Normalizar factores con coma decimal, municipios únicos y payloads auxiliares. |
| `services/inventario/inventarioFormulariosService.ts` | Compartir contratos y valores iniciales de inventario y resolver identificadores de bodegas, motivos y tipos de movimiento. |
| `services/inventario/inventarioBarcodeService.ts` | Normalizar y generar códigos de barras e identificar productos. El renderizado de SVG sigue en presentación. |
| `services/inventario/ordenCompraLineaCalculo.ts` y `ordenCompraIdUtils.ts` | Alojar los cálculos de líneas e identificadores compartidos fuera de presentación. Las rutas anteriores reexportan estas implementaciones para conservar consumidores existentes. |
| `services/inventario/inventarioTipoMovimientoKardex.ts` | Compartir clasificación y selección de tipos operativos de Kardex. La ruta anterior conserva una reexportación de compatibilidad. |
| `hooks/inventario/useInventarioRealtime.ts` y `useInventarioTarjetasDinamicas.ts` | Ubicar los hooks compartidos fuera de la capa de componentes. Las rutas anteriores reexportan los hooks. |
| `config/inventarioModulosCatalog.ts` y `utils/inventarioComprasMensajes.ts` | Compartir configuración del menú y mensajes de compras sin que los hooks importen desde presentación. Conservan reexportaciones desde sus rutas anteriores. |
| `types/inventarioProductosPresentacion.ts` | Centralizar contratos de formularios y targets de imágenes. Los ocho modales afectados importan y reexportan esos contratos, evitando dependencias inversas desde hooks y servicios. |
| Modales `InventarioComprobanteEntradaModal`, `InventarioProveedorModal`, `InventarioSkuModal`, `InventarioTipoProductoModal`, `InventarioTipoMovimientoModal`, `InventarioUnidadMedidaModal`, `ProductoImagenCardModal` y `CategoriaImagenModal` | Compartir sus tipos desde `app/types` sin cambiar sus props públicas ni su implementación visual. Esto no representa una refactorización de toda la lógica interna de esos modales. |
| `tests/inventarioProductosDominio.test.mjs` | Verificar fórmulas financieras, payloads, reglas comerciales, referencias legacy, unicidad, movimientos y orden de operaciones de media. |
| `tests/helpers/servicioSandboxLoader.mjs` | Ejecutar las mismas aserciones de servicios con TypeScript en memoria cuando el entorno no permite el bundling. Sustituye HTTP por el transporte simulado de las pruebas; no se carga en la aplicación. Requiere Node con `module.registerHooks` (disponible en el Node 22.23 de esta verificación). |

### Registro de cada afectación futura

Cada cambio debe documentarse junto al código afectado, sin atribuirle responsabilidades que todavía no cumple:

1. En el archivo: comentario de módulo con la responsabilidad, las dependencias y lo delegado a otras capas.
2. En las funciones públicas del servicio: entradas y salida relevantes, unidades, efectos, condiciones especiales y errores. Ejemplo: una edición sin diferencias no debe emitir una escritura HTTP.
3. En la descripción del cambio: componente afectado, lógica extraída, servicio responsable y comportamiento observable que se conserva o modifica.
4. En la validación: pruebas de reglas o contratos que puedan romperse; no basta con comprobar que la función fue movida.

No se deben importar componentes desde servicios ni trasladar reglas de negocio a hooks solo para reducir el tamaño de un `.tsx`. Los archivos que superen 2000 líneas requieren división por dominio o responsabilidad. Los componentes grandes que aún existen fuera de este alcance no se consideran corregidos por esta documentación.

### Comprobaciones disponibles

```bash
npm run validate:layers
node --test tests/membresiaPresentacion.test.mjs tests/membresiaConfiguracionService.test.mjs tests/membresiaEdicion.test.mjs tests/serviciosCentralizados.test.mjs tests/serviciosHttpEquivalencia.test.mjs
node --test tests/corporativoDominio.test.mjs
node --test tests/inventarioProductosDominio.test.mjs
```

Para verificar servicios dentro de un sandbox que impida resolver archivos con el binario de bundling:

```bash
node --import ./tests/helpers/servicioSandboxLoader.mjs --test tests/inventarioProductosDominio.test.mjs
```

`membresiaPresentacion.test.mjs` protege la separación de las nueve vistas refactorizadas; permite helpers que renderizan JSX y guardas de carga visual, pero impide estado, efectos y operaciones asíncronas en sus componentes principales. No certifica todos los componentes del repositorio. El validador de capas usa un baseline de deuda existente, por lo que un resultado correcto indica ausencia de infracciones nuevas según sus reglas, no ausencia total de deuda arquitectónica.

## Tecnologías Principales

### Core
- **React 19.2** - Biblioteca principal para construir la interfaz de usuario
- **TypeScript 5.9** - Tipado estático para mayor seguridad y mantenibilidad del código
- **Vite** - Herramienta de desarrollo ultrarrápida y bundler optimizado
- **React Router DOM 7.9** - Manejo de rutas y navegación en la aplicación

### Sistema de Diseño
- **Tailwind CSS 3.4** - Framework de utilidades CSS para estilos rápidos y consistentes
- **Shadcn UI** - Colección de componentes accesibles y personalizables construidos sobre Radix UI
  - Componentes incluidos: Avatar, Dialog, Dropdown Menu, Label, Select, Separator, Slot, Switch, Tabs, Button, Card, Input, Badge, y más
- **Lucide React** - Biblioteca de iconos moderna y ligera
- **class-variance-authority** - Gestión de variantes de componentes
- **tailwind-merge & clsx** - Utilidades para combinar clases de Tailwind de manera inteligente

### Gestión de Estado y Datos
- **Context API** - Gestión de estado global a través de providers personalizados
- **LocalStorage** - Persistencia de sesión y datos del carrito
- **Bearer Token** - Sistema de autenticación mediante tokens JWT almacenados en localStorage

### Formularios y Validación
- **React Hook Form 7.66** - Gestión eficiente de formularios con mínimos re-renders
- **Zod 4.1** - Validación de schemas con TypeScript-first
- **@hookform/resolvers** - Integración entre React Hook Form y Zod

### Notificaciones y Alertas
- **SweetAlert2 11.26** - Modales y alertas elegantes y personalizables
  - Implementamos un wrapper personalizado para soporte de tema claro/oscuro
  - Estilos dinámicos que se adaptan automáticamente al tema activo
- **React Toastify 11.0** - Notificaciones tipo toast para feedback rápido al usuario

### Comunicación en Tiempo Real
- **Socket.io Client 4.8** - WebSockets para funcionalidades en tiempo real
  - Notificaciones instantáneas
  - Actualización de estados en vivo

### Temas
- **next-themes** - Gestión de tema claro/oscuro con persistencia automática
- Sistema de variables CSS dinámicas para cambio de tema fluido
- Paleta de colores personalizada (Tickle Me Pink, Sunset, Blush, Raspberry Rose)

## Estructura del Proyecto

```
src/
├── app/
│   ├── hooks/              # Custom hooks
│   │   ├── useMembership.ts        # Gestión de membresías
│   │   ├── useMembershipForm.ts    # Formulario de membresía (3 pasos)
│   │   ├── useMembershipPaymentForm.ts # Lógica de pago con métodos múltiples
│   │   ├── useReferralLink.ts      # Links de referido
│   │   └── useUsers.ts             # Gestión de usuarios
│   ├── presentation/       # Capa de presentación
│   │   ├── components/     # Componentes reutilizables
│   │   │   ├── about/      # Componentes de "Sobre Nosotros"
│   │   │   ├── admin/      # Componentes del panel administrativo
│   │   │   ├── affiliate/  # Componentes del programa de afiliados
│   │   │   ├── common/     # Componentes comunes (Button, Card, Input, etc.)
│   │   │   ├── footer/     # Footer responsive con newsletter
│   │   │   ├── hero/       # Banner principal
│   │   │   ├── membership/ # Componentes de membresía con MembershipStepContent
│   │   │   └── navbar/     # Navegación principal con tema
│   │   ├── layouts/        # Layouts principales (Admin, Auth, Public)
│   │   └── pages/          # Páginas de la aplicación
│   │       ├── admin/      # Dashboard y gestión administrativa
│   │       ├── carrito/    # Carrito de compras
│   │       ├── checkout/   # Proceso de pago
│   │       ├── home/       # Página principal
│   │       ├── login/      # Autenticación
│   │       ├── membresia/  # Flujo de membresía
│   │       │   ├── MembershipPayment.tsx  # Página principal (3 pasos)
│   │       │   └── MembershipDashboard.tsx # Dashboard de referidos
│   │       ├── perfil/     # Perfil de usuario
│   │       └── productos/  # Catálogo de productos
│   ├── providers/          # Context Providers
│   │   ├── AuthProvider.tsx       # Gestión de autenticación
│   │   ├── CartProvider.tsx       # Estado del carrito
│   │   ├── LoadingProvider.tsx    # Estados de carga
│   │   └── MembershipProvider.tsx # Gestión de membresías
│   ├── router/             # Configuración de rutas
│   │   ├── LayoutRoutes.jsx       # Rutas con layouts
│   │   ├── MembershipRoutes.jsx   # Rutas parametrizadas de membresía
│   │   └── PrivateRoute.jsx       # Protección de rutas
│   ├── services/           # Servicios de API
│   │   ├── adminService.ts        # Servicios administrativos
│   │   ├── api.ts                 # Configuración base con interceptores
│   │   ├── authService.ts         # Autenticación y autorización
│   │   ├── clientService.ts       # Servicios del cliente
│   │   ├── membershipService.ts   # Gestión de membresías
│   │   ├── postsService.ts        # Servicios de posts
│   │   └── routeService.ts        # Utilidades de rutas
│   └── socket/             # Comunicación WebSocket
│       ├── index.ts        # Inicialización de Socket.io
│       ├── socketEvents.ts # Eventos y listeners
│       ├── socketService.ts # Servicios Socket
│       ├── socketTypes.ts   # Tipos para Socket
│       └── useSocket.ts     # Hook para Socket
├── assets/                 # Recursos estáticos
├── components/
│   ├── common/             # Componentes reutilizables
│   │   ├── CustomStepper.tsx       # Indicador de pasos para membresía
│   │   └── FormField.tsx           # Campo de formulario reutilizable
│   ├── membership/         # Componentes específicos de membresía
│   │   └── MembershipStepContent.tsx # Contenido dinámico de los 3 pasos
│   └── ui/                 # Componentes Shadcn UI
├── data/                   # Datos de ejemplo
│   ├── products.json       # Catálogo de productos
│   └── users.json          # Usuarios de ejemplo
├── lib/                    # Utilidades
│   ├── index.ts           # Exportaciones principales
│   ├── sweetalert.ts      # Wrapper de SweetAlert con soporte de temas
│   ├── utils.ts           # Funciones auxiliares
│   ├── validators.ts      # Validadores compartidos
│   ├── membership/        # Utilidades de membresía
│   │   ├── createMembership.ts
│   │   └── initiateMembershipCheckout.ts
│   ├── wompi/             # Integración con Wompi
│   │   ├── generateCheckout.ts
│   │   └── generateIntegrity.ts
│   └── types/             # Tipos globales
│       ├── common.ts      # Tipos comunes
│       ├── components.ts  # Props de componentes
│       ├── posts.ts       # Tipos de posts
│       ├── wompi.ts       # Tipos de Wompi
│       └── env.d.ts       # Tipos de variables de entorno
├── socket/                 # Configuración de Socket.io (legacy)
└── types/                  # Definiciones de TypeScript
```

## Características Principales

### Sistema de Autenticación
- Login y registro de usuarios
- Autenticación basada en JWT (Bearer Token)
- Tokens almacenados en localStorage
- Rutas protegidas con validación de roles (ADMIN, CLIENTE)
- Refresh automático de sesión
- Logout con limpieza completa de datos
- Flujo de membresía con tokens de referido

### Sistema de Membresía
- **Flujo completo de membresía con 3 pasos**:
  1. Email - Captura del correo del usuario
  2. Resumen - Información de la membresía a adquirir
  3. Pago - Selección del método de pago con opciones específicas

- **Métodos de pago integrados**:
  - **Nequi**: Validación de número telefónico colombiano (formato: 3XXXXXXXXX)
  - **Tarjeta de Crédito/Débito**: 
    - Tokenización con Wompi
    - Selección de tipo de tarjeta (crédito/débito)
    - Para crédito: selector de cuotas (1, 2, 3, 6, 12)
    - Para débito: 1 cuota automática
  - **PSE (Pago Seguro en Línea)**:
    - Campos requeridos: tipo de persona, tipo de documento, número de documento, banco
    - Campos de contacto: nombre completo, número telefónico
    - Integración con portal de Wompi para redirección

- **Flujo de pago con payment_flow**:
  - API: Para Nequi y Tarjeta
  - CHECKOUT: Para PSE con redirección a Wompi

- **Rutas parametrizadas con tokens de referido**:
  - Ruta: `/membresia/pago/:token`
  - Token extraído del enlace de invitación
  - Validación en cada paso del flujo
  - Bearer token usado en peticiones al backend

- **Dashboard de membresía**:
  - Resumen de referidos y comisiones
  - Tabla de vouchers con filtrado (solo no pendientes)
  - Generación de enlaces y códigos de referido
  - Estadísticas en tiempo real

### Gestión de Carrito
- Carrito persistente en localStorage
- Añadir/eliminar productos con confirmación (SweetAlert2)
- Actualización de cantidades en tiempo real
- Cálculo automático de totales
- Integración con sistema de colores de productos
- Vista previa en dropdown del navbar

### Navegación Principal
- **Navbar responsive** con:
  - Logo y menú de navegación principal
  - Autenticación: botones de login/logout condicionales
  - Búsqueda de productos en tiempo real
  - Selector de tema (claro/oscuro)
  - Carrito con contador de items
  - Acceso a panel administrativo para admins
  - Navegación móvil colapsible

### Panel Administrativo
- Dashboard con KPIs y estadísticas
- Gestión de usuarios (CRUD completo)
- Gestión de productos y categorías
- Gestión de pedidos
- Configuración del sistema
- Tabla de datos con paginación y búsqueda
- Acceso restringido solo para administradores

### Modal de Publicidad Personalizado
- Modal inteligente que se muestra según contexto:
  - Promociones especiales en homepage
  - Ofertas de membresía en páginas de productos
  - Descuentos de referido en páginas de perfil
- Cierre automático con timeout personalizable
- No interfiere con flujos críticos (checkout, login)
- Puede cerrarse manualmente por el usuario
- Integración con sistema de temas

### Sistema de Temas
- Modo claro y oscuro
- Toggle de tema en navbar (desktop y móvil)
- Persistencia de preferencia del usuario
- Variables CSS dinámicas con HSL
- SweetAlert2 adaptado al tema activo
- Componentes Shadcn UI totalmente compatibles

### Experiencia de Usuario
- Diseño responsive mobile-first
- Animaciones suaves con Tailwind CSS
- Notificaciones toast para feedback inmediato
- Modales elegantes con SweetAlert2
- Loading states en operaciones asíncronas
- Navegación intuitiva con indicadores visuales

### Perfil de Usuario
- Edición de información personal
- Gestión de direcciones de envío
- Subida de foto de perfil
- Historial de pedidos
- Gestión de membresía
- Formularios no controlados con refs para mejor rendimiento

## Instalación y Configuración

### Requisitos Previos
- Node.js 18+ 
- npm o yarn

### Instalación

```bash
# Clonar el repositorio
git clone https://github.com/Samnxx01/mabs-frontend.git

# Navegar al directorio
cd mabs-frontend

# Instalar dependencias
npm install
```

### Variables de Entorno

Crea un archivo `.env` en la raíz del proyecto:

```env
VITE_API_URL=http://localhost:3000/api
VITE_SOCKET_URL=http://localhost:3000
```

### Ejecutar en Desarrollo

```bash
npm run dev
```

La aplicación estará disponible en `http://localhost:5173`

### Build para Producción

```bash
npm run build
```

Los archivos optimizados se generarán en la carpeta `dist/`

### Preview de Producción

```bash
npm run preview
```

## Arquitectura de Autenticación

### Flujo de Login
1. Usuario ingresa credenciales
2. Se envía petición POST a `/auth/login`
3. Backend responde con token JWT y datos del usuario
4. Token se almacena en localStorage como `token`
5. Datos del usuario se guardan en Context API
6. Todas las peticiones subsecuentes incluyen el header `Authorization: Bearer {token}`

### Interceptor de Axios
```javascript
// Configuración automática del Bearer Token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

### Protección de Rutas
Las rutas privadas verifican:
- Existencia de token en localStorage
- Usuario válido en AuthContext
- Rol apropiado para acceso (ADMIN para rutas administrativas)

## Flujo de Membresía Detallado

### Paso 1: Email
- Solicita el correo del usuario
- Validación de formato de email
- Usuario continúa con el enlace de referido

### Paso 2: Resumen
- Muestra información de la membresía
- Precio total en COP
- Email confirmado del usuario
- Botón para proceder al pago

### Paso 3: Pago
**Métodos disponibles:**

#### 1. Nequi
- Solicita número de teléfono
- Validación: 3XXXXXXXXX (10 dígitos)
- Payment flow: API
- Webhook de confirmación automática

#### 2. Tarjeta de Crédito/Débito
- Selector de tipo: Crédito o Débito
- Si es **Crédito**: 
  - Selector de cuotas (1, 2, 3, 6, 12)
  - Integración con Wompi para tokenización
  - Payment flow: API
- Si es **Débito**: 
  - 1 cuota automática (no mostrar selector)
  - Integración con Wompi para tokenización
  - Payment flow: API

#### 3. PSE
- Campos obligatorios:
  - Tipo de persona (Natural/Jurídica)
  - Tipo de documento (CC/CE/NIT)
  - Número de documento
  - Banco (dropdown con 20+ opciones)
  - **Nombre completo**
  - **Número de teléfono**
- Payment flow: CHECKOUT
- Redirección a portal de Wompi
- Webhook de confirmación

### Estructura del Payload de Pago

#### Para Nequi/Tarjeta (API):
```json
{
  "emailInvitado": "usuario@email.com",
  "payment_flow": "API",
  "payment_method_type": "NEQUI" | "CARD",
  "payment_method": {
    "type": "NEQUI" | "CARD",
    "phone_number": "3145678901",
    "installments": 1,
    "token": "wompi_token_xxxxx"
  }
}
```

#### Para PSE (CHECKOUT):
```json
{
  "emailInvitado": "usuario@email.com",
  "payment_flow": "CHECKOUT",
  "payment_method": {
    "type": "PSE",
    "user_type": 0,
    "user_legal_id_type": "CC",
    "user_legal_id": "1099888777",
    "financial_institution_code": "1007",
    "payment_description": "Membresía Premium - Ref: xxxxx"
  },
  "customer_data": {
    "phone_number": "3145678901",
    "full_name": "Juan Pérez"
  }
}
```

### Rutas Parametrizadas

#### Ruta de Membresía:
```
/membresia/pago/:token
```

- `:token` - Token de referido extraído de `useParams()`
- Validación en cada paso con `validateStep()`
- Token enviado en header `Authorization: Bearer {token}`
- Mensaje de error si token es inválido o vacío

#### Generación de Links:
```
/membresia/pago/0bf719b86d98cdefa34b7b96491ab705...
```

### Dashboard de Membresía

**Ruta:** `/membresia/dashboard`

**Funcionalidades:**
- Resumen de estadísticas (total de vouchers, saldo actual, pagado, pendiente)
- Tabla de vouchers con columnas:
  - Fecha
  - Ciclo
  - Monto
  - Motivo
  - ~~Estado~~ (omitido por requisito)
- Filtrado automático (solo muestra vouchers no pendientes)
- Generación de enlaces de referido
- Copiar código o enlace al portapapeles
- Compartir mediante navegador (si está disponible)
- Recarga de datos en tiempo real

## SweetAlert2 Personalizado

Implementamos un wrapper para SweetAlert2 que detecta automáticamente el tema activo:

```typescript
// lib/sweetalert.ts
export const swalFire = (options: SweetAlertOptions) => {
  const currentTheme = document.documentElement.classList.contains('dark') 
    ? 'dark' 
    : 'light';
  
  const themeStyles = getThemeStyles(currentTheme);
  return Swal.fire({ ...options, ...themeStyles });
};
```

Esto asegura que todos los modales de confirmación se vean correctamente en ambos temas.

## Integración con Wompi

### Wompi API
- **Endpoint de tokenización**: `https://production.wompi.co/v1/tokens/cards`
- **Clave pública**: Almacenada en variable de entorno `VITE_WOMPI_PUBLIC_KEY`
- **Tokens de tarjeta**: Se obtienen antes de enviar al backend
- **Integridad**: Generada con algoritmo SHA-256 desde el backend

### Flujo de Pago:
1. Usuario completa datos de tarjeta
2. Frontend tokeniza con Wompi usando clave pública
3. Backend recibe token + método de pago
4. Backend genera checkout o procesa pago directo
5. Para PSE: redirección a portal de Wompi
6. Para Nequi/Tarjeta: confirmación en modal

## Shadcn UI

Los componentes de Shadcn UI están configurados con un sistema de variables CSS que permite personalización total:

- Paleta de colores personalizada (primary, secondary, muted, destructive)
- Componentes accesibles y conformes a ARIA
- Totalmente tipados con TypeScript
- Estilos consistentes con Tailwind CSS
- Variantes oscuras automáticas

## Scripts Disponibles

```bash
npm run dev      # Servidor de desarrollo (puerto 5173)
npm run build    # Build de producción
npm run preview  # Preview del build
npm run lint     # Verificar código con ESLint
```

## Variables de Entorno Requeridas

```env
# API
VITE_API_BASE_URL=http://localhost:3000/api

# Wompi
VITE_WOMPI_PUBLIC_KEY=pub_prod_xxxxxxxxxxxxxx

# Socket.io (opcional)
VITE_SOCKET_URL=http://localhost:3000
```

## Componentes Clave del Proyecto

### useMembershipPaymentForm Hook
- Gestión completa del formulario de 3 pasos
- Validación por paso
- Manejo de múltiples métodos de pago
- Generación de payloads con `payment_flow`
- Integración con Wompi para tokenización

### MembershipStepContent Componente
- Renderización dinámica de contenido por paso
- Campos específicos por método de pago
- Validación visual y feedback en tiempo real
- Estilos adaptados a tema claro/oscuro

### CustomStepper Componente
- Indicador visual de progreso (3 pasos)
- Navegación entre pasos
- Estados: activo, completado, deshabilitado

## Consideraciones de Desarrollo

### Seguridad
- Tokens JWT almacenados en localStorage (considerar sessionStorage para mayor seguridad)
- Bearer token en header `Authorization` de todas las peticiones
- Validación de roles en rutas protegidas
- Validación de emails antes de procesar

### Performance
- Lazy loading de componentes pesados
- Memoización de componentes frecuentes
- Optimización de imágenes
- Caché de datos del usuario en localStorage

### Mantenibilidad
- TypeScript en todo el proyecto
- Componentes reutilizables con props tipadas
- Servicios centralizados para API
- Documentación en código comentado

### Testing
- Validaciones en frontend antes de enviar
- Mensajes de error específicos por campo
- Toast notifications para feedback
- Modales SweetAlert2 para confirmaciones críticas

