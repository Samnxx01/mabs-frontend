# Revisi?n de responsabilidades del frontend

La capa de presentaci?n consume servicios. Los servicios concentran HTTP, normalizaci?n, conversiones de unidades y construcci?n de payloads; hooks y componentes conservan estado y comportamiento visual.

Se encontr? una extracci?n HTTP previa en el ?rbol de trabajo; se conserva sin revertirla. Esta revisi?n no certifica que toda la l?gica de negocio del frontend est? centralizada.

## Cambios de esta revisi?n

- `Configuracionmembresia` y `MembresiaRenovacionFields` consumen `services/admin/membresiaEdicionService.ts`: formularios, diferencias de edici?n, renovaciones, conversiones horas/d?as y centavos, opciones guardadas y normalizaci?n de tipos de pago.
- `configuracionmembresiaService.cargarOpcionesPagoMembresia` adapta las variantes de respuesta del cat?logo. El componente conserva carga, errores y estado visual.
- `presentation/.../membresiaEdicion.ts` reexporta el servicio para compatibilidad; no contiene l?gica.

## Componentes prioritarios para continuar

El tama?o y n?mero de estados son indicadores de revisi?n, no prueba de l?gica de negocio. Los archivos de m?s de 2000 l?neas requieren divisi?n por responsabilidad seg?n la regla indicada. Esta tabla mide el ?rbol de trabajo actual, incluidos cambios previos.

| Componente | L?neas | useState |
|---|---:|---:|
| `src/app/presentation/pages/admin/ParametrosGobernanza.tsx` | 7118 | 76 |
| `src/app/presentation/pages/admin/TenantDbManager.tsx` | 3678 | 56 |
| `src/app/presentation/pages/admin/GestionRutas.tsx` | 3460 | 65 |
| `src/app/presentation/pages/admin/PoliticasRuntimePanel.tsx` | 3192 | 43 |
| `src/app/presentation/pages/admin/GestionProductos.tsx` | 3156 | 54 |
| `src/app/presentation/pages/admin/Inventario.tsx` | 2910 | 64 |
| `src/app/presentation/pages/admin/gobernanza/GobernanzaFormFieldsInner.tsx` | 2767 | 1 |
| `src/app/presentation/pages/admin/ParametrizacionCatologTenant.tsx` | 2555 | 31 |
| `src/app/presentation/pages/admin/components/InventarioFormulariosTenantModal.tsx` | 2347 | 26 |
| `src/app/presentation/pages/admin/PublicidadPanel.tsx` | 1920 | 31 |
| `src/app/presentation/pages/admin/Dashboard.tsx` | 1808 | 48 |
| `src/app/presentation/pages/admin/components/VentaWompiSecuenciaModal.tsx` | 1776 | 19 |
| `src/app/presentation/pages/admin/ContenedorParametrizacion.tsx` | 1577 | 41 |
| `src/app/presentation/pages/admin/ParametrizacionMembresia/Configuracionmembresia.tsx` | 1459 | 32 |
| `src/app/presentation/pages/admin/ParametrizacionMenu.tsx` | 1433 | 18 |
| `src/app/presentation/pages/admin/PedidosAprobadosCarrito.tsx` | 1361 | 42 |
| `src/app/presentation/pages/checkout/Checkout.tsx` | 1354 | 13 |
| `src/app/presentation/pages/admin/UsuariosTenant.tsx` | 1333 | 29 |
| `src/app/presentation/pages/admin/components/InventarioSkuCatalogoModal.tsx` | 1225 | 22 |
| `src/app/presentation/pages/admin/DashboardPipelineBComision.tsx` | 1207 | 9 |

La separaci?n de los componentes grandes sigue pendiente: revisar por dominio validaciones, c?lculos, ensamblado de payloads y orquestaci?n; mantener confirmaciones, notificaciones y apertura de di?logos en presentaci?n. No mover autom?ticamente JSX o useState a servicios.
