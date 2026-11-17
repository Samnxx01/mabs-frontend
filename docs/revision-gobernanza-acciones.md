# Revisi?n de acciones y APIs de Gobernanza

Fecha: 2026-11-16.

## Alcance comprobado

56 operaciones del cat?logo frontend: 16 de Tenants, 8 de Permisos, 9 de Reglas y 23 de Corporativo. Se conservaron los formularios compartidos y el dise?o.

Para cada operaci?n se comprob? la coincidencia de m?todo y ruta con el inventario de rutas del backend, la resoluci?n de formulario y campos, y la solicitud que genera el ejecutor compartido. Las llamadas HTTP y las dependencias de datos se simularon: estas pruebas no verifican persistencia en MongoDB, autorizaci?n real ni respuestas de un servidor activo.

Tambi?n se probaron 16 funciones de configuraci?n del m?dulo y sus rechazos de API, la selecci?n expl?cita de acciones que comparten pantalla, los par?metros obligatorios, la limpieza del estado tras errores, la eliminaci?n de vistas con PATCH y la creaci?n de reglas de usuario desde el flujo de actualizaci?n.

## Correcciones

- Separaci?n de ruta SPA y ruta API en ambos repositorios.
- Identificadores por acci?n para evitar descartar botones de una misma configuraci?n, tanto en backend como en el men? alternativo frontend.
- Alineaci?n de TenantCrearGlobalAdminForm, TenantSuperAdminEstadoForm y ReglasActualizarSaAlcancePanel entre ambos repositorios.
- Prioridad de la acci?n elegida en la URL sobre la primera acci?n de una pantalla compartida; conservaci?n de la selecci?n al navegar entre pantallas.
- Botones de ejecuci?n y configuraci?n de las tarjetas de Tenants conectados al cat?logo de botones gobernados.
- Rechazo de rutas SPA o par?metros sin resolver antes de enviar una solicitud.
- Tipos de filtros y normalizaci?n de respuestas alineados con los datos consumidos por el men?.

## Validaci?n

- 108 pruebas aprobadas; comando reproducible:

```powershell
node --test tests/gobernanzaAcciones.test.mjs tests/gobernanzaModulo.test.mjs tests/gobernanzaEjecucion.test.mjs tests/gobernanzaConfiguracion.test.mjs tests/reglasSaCarga.test.mjs
```

- `npm run build`: aprobado.
- Backend `npm run validate:architecture`: aprobado.
- `git diff --check`: aprobado.
- `npx tsc --noEmit`: falla en el proyecto. El segundo chequeo produjo 438 l?neas de diagn?stico; no quedaron diagn?sticos en los archivos modificados de mapeo, selecci?n, tipos y tarjetas. Persisten diagn?sticos en otros archivos de Gobernanza y del resto del frontend. La compilaci?n Vite no sustituye este chequeo.

## Pendiente de entorno real

No hubo servidores disponibles en localhost:4000, localhost:5173 ni localhost:8080. Se solicit? una URL de pruebas con sesi?n activa. Queda pendiente comprobar los clics en navegador, el alcance JWT por rol, las configuraciones publicadas en MongoDB y la persistencia real de altas, cambios, desactivaciones y eliminaciones. No se realizaron escrituras en una base de datos durante esta revisi?n.

## Inventario de operaciones

En todas las filas, ?prueba automatizada? significa contrato local y solicitud con API simulada, no ejecuci?n contra un servidor.

### Tenants

| Acci?n | M?todo | API | Verificaci?n |
| --- | --- | --- | --- |
| `tenant-listar-libres` | GET | `/api/config/global/creacion/usu/tenant/libres` | Prueba automatizada |
| `tenant-listar-libres-superadmin` | GET | `/api/config/global/creacion/usu/tenant/libres` | Prueba automatizada |
| `tenant-listar-libres-tenantglobal` | GET | `/api/config/global/creacion/usu/tenant/libres` | Prueba automatizada |
| `tenant-crear-global-usuario` | POST | `/api/config/global/creacion/usu/tenant/global` | Prueba automatizada |
| `tenant-crear-global-admin` | POST | `/api/config/global/creacion/usu/tenant/global` | Prueba automatizada |
| `tenant-superadmin-insert-dios` | POST | `/api/guardar/registro/admin/dios` | Prueba automatizada |
| `tenant-superadmin-insert-usuario` | POST | `/api/registro/usuario/superadmin` | Prueba automatizada |
| `tenant-superadmin-insert-rol-tenant` | POST | `/api/seguridad/tenant/roles` | Prueba automatizada |
| `tenant-superadmin-insert-rol-admin` | POST | `/api/seguridad/roles/admin` | Prueba automatizada |
| `tenant-superadmin-insert-documento` | POST | `/api/config/global/creacion/superAdmin/tenant/global` | Prueba automatizada |
| `tenant-superadmin-desactivar` | DELETE | `/api/config/global/desactivar/tenant/superadmin/:id` | Prueba automatizada |
| `tenant-superadmin-eliminar` | DELETE | `/api/config/global/eliminar/tenant/superadmin/:id` | Prueba automatizada |
| `tenant-actualizar-global` | PUT | `/api/config/global/actualizar/tenant/superadmin/:id` | Prueba automatizada |
| `tenant-global-actualizar-propio` | PUT | `/api/config/global/actualizar/tenant/global/:id` | Prueba automatizada |
| `tenant-desactivar-global` | DELETE | `/api/config/global/desactivar/tenant/global/:id` | Prueba automatizada |
| `tenant-eliminar-global` | DELETE | `/api/config/global/eliminar/tenant/global/:id` | Prueba automatizada |

### Permisos

| Acci?n | M?todo | API | Verificaci?n |
| --- | --- | --- | --- |
| `perm-listar-herencias` | GET | `/api/config/permisos/listar/usu/tenant/libres` | Prueba automatizada |
| `perm-usuario-tenant-global` | POST | `/api/config/permisos/usu/tenant/global` | Prueba automatizada |
| `perm-admin-tenant-global` | POST | `/api/config/permisos/creacion/admin/superadmin/global` | Prueba automatizada |
| `perm-admin-tenant-global-listar` | GET | `/api/config/permisos/creacion/admin/tenant/global?incluirSuperAdmin=false` | Prueba automatizada |
| `perm-admin-tenant-global-actualizar-sa` | PUT | `/api/config/permisos/creacion/admin/tenant/global/:id` | Prueba automatizada |
| `perm-admin-tenant-global-actualizar-tg` | PUT | `/api/config/permisos/creacion/admin/tenant/global/:id` | Prueba automatizada |
| `perm-admin-tenant-global-desactivar` | DELETE | `/api/config/permisos/creacion/admin/tenant/global/:id` | Prueba automatizada |
| `perm-admin-tenant-global-eliminar` | DELETE | `/api/config/permisos/creacion/admin/tenant/global/:id/force` | Prueba automatizada |

### Reglas

| Acci?n | M?todo | API | Verificaci?n |
| --- | --- | --- | --- |
| `tenant-crear-global-reglas` | POST | `/api/config/tenant/tipo/crear/globales/reglas/jerarquia/roles` | Prueba automatizada |
| `tenant-listar-reglas` | GET | `/api/config/tenant/listar/reglas` | Prueba automatizada |
| `tenant-actualizar-global-reglas` | PUT | `/api/config/tenant/tipo/actualizar/globales/reglas/jerarquia` | Prueba automatizada |
| `tenant-desactivar-global-reglas` | DELETE | `/api/config/tenant/tipo/desactivar/globales/reglas/jerarquia` | Prueba automatizada |
| `tenant-eliminar-global-reglas` | DELETE | `/api/config/tenant/tipo/eliminar/globales/reglas/jerarquia` | Prueba automatizada |
| `tenant-crear-dios-reglas` | POST | `/api/config/tenant/tipo/crear/dios/reglas/jerarquia/roles` | Prueba automatizada |
| `tenant-actualizar-dios-reglas` | PUT | `/api/config/tenant/tipo/actualizar/dios/reglas/jerarquia/roles` | Prueba automatizada |
| `tenant-listar-dios-reglas` | GET | `/api/config/tenant/tipo/listar/dios/reglas/jerarquia/roles/:tenantSuperAdmin` | Prueba automatizada |
| `tenant-eliminar-dios-reglas` | DELETE | `/api/config/tenant/tipo/eliminar/dios/reglas/jerarquia/roles/:tenantSuperAdmin/:id` | Prueba automatizada |

### Corporativo

| Acci?n | M?todo | API | Verificaci?n |
| --- | --- | --- | --- |
| `corp-listar-tenant` | GET | `/api/config/permisos/corporativo/listar/tenant` | Prueba automatizada |
| `corp-crear-tenant` | POST | `/api/config/permisos/corporativo/crear/tenant` | Prueba automatizada |
| `corp-actualizar-tenant` | PUT | `/api/config/permisos/corporativo/actualizar/tenant/:id` | Prueba automatizada |
| `corp-desactivar-tenant` | DELETE | `/api/config/permisos/corporativo/desactivar/tenant/:id` | Prueba automatizada |
| `corp-eliminar-tenant` | DELETE | `/api/config/permisos/corporativo/eliminar/tenant/:id` | Prueba automatizada |
| `corp-listar-catalogo` | GET | `/api/config/permisos/corporativo/listar/catalogo` | Prueba automatizada |
| `corp-crear-catalogo` | POST | `/api/config/permisos/corporativo/guardar/catologo/tenant/corporativo` | Prueba automatizada |
| `corp-modificar-catalogo` | PUT | `/api/config/permisos/corporativo/modificar/catalogo/:id` | Prueba automatizada |
| `corp-desactivar-catalogo` | DELETE | `/api/config/permisos/corporativo/desactivar/catalogo/:id` | Prueba automatizada |
| `corp-crear-rol` | POST | `/api/config/permisos/corporativo/guardar/roles/tenant/corporativo` | Prueba automatizada |
| `corp-listar-nvl-global` | GET | `/api/config/permisos/corporativo/listar/nvl/global` | Prueba automatizada |
| `corp-crear-nvl-global` | POST | `/api/config/permisos/corporativo/crear/tenant/nvl/corporativo` | Prueba automatizada |
| `corp-modificar-nvl-global` | PUT | `/api/config/permisos/corporativo/modificar/nvl/global/:id` | Prueba automatizada |
| `corp-desactivar-nvl-global` | DELETE | `/api/config/permisos/corporativo/desactivar/nvl/global/:id` | Prueba automatizada |
| `corp-listar-nvl-corp` | GET | `/api/config/permisos/corporativo/listar/nvl/corporativo` | Prueba automatizada |
| `corp-crear-nvl-corp` | POST | `/api/config/permisos/corporativo/guardar/nvl/corporativo` | Prueba automatizada |
| `corp-modificar-nvl-corp` | PUT | `/api/config/permisos/corporativo/modificar/nvl/corp/:id` | Prueba automatizada |
| `corp-desactivar-nvl-corp` | DELETE | `/api/config/permisos/corporativo/desactivar/nvl/corp/:id` | Prueba automatizada |
| `corp-listar-parametrizacion` | GET | `/api/config/permisos/corporativo/listar/parametrizacion` | Prueba automatizada |
| `corp-guardar-parametrizacion` | POST | `/api/config/permisos/corporativo/guardar/parametrizacion` | Prueba automatizada |
| `corp-modificar-parametrizacion` | PUT | `/api/config/permisos/corporativo/modificar/parametrizacion/:id` | Prueba automatizada |
| `corp-desactivar-parametrizacion` | DELETE | `/api/config/permisos/corporativo/desactivar/parametrizacion/:id` | Prueba automatizada |
| `corp-crear-herencia` | POST | `/api/config/permisos/corporativo/crear/herencia/permisos/tenant` | Prueba automatizada |

