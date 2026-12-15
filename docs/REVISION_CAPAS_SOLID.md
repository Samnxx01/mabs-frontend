# Revisión de capas de mabs-frontend

Trabajo verificado sobre `master`. La revisión se distribuyó entre tres agentes: administración, gobernanza y presentación pública. No se modificó el backend.

## Organización

La dirección de dependencias es `presentación → hooks → servicios`; contratos compartidos en `app/types`, catálogos en `app/config` y transformaciones puras en utilidades o servicios del dominio. Los componentes conservan renderizado y eventos visuales. Los hooks coordinan estado, efectos y acciones. Los servicios concentran transporte y operaciones del dominio.

Las extracciones abarcan checkout y minicart, perfil, SEO, bypass, herencias, corporativos, modales de roles y configuración/reglas de gobernanza. Se mantienen fachadas para los imports existentes. Estas fachadas usan exportaciones explícitas donde el generador de endpoints necesita seguir símbolos hasta su implementación; una exportación `*` podía ocultar endpoints después de mover un hook.

Los contratos de facturación y resultado de pago eliminan dependencias de servicios hacia componentes. Los 71 contratos de inventario están separados del cliente HTTP y se reexportan para compatibilidad; se comprobó que esa extracción producía el mismo JavaScript ejecutable.

Esto aplica responsabilidad única y contratos independientes de la vista. No introduce jerarquías de clases ni modifica validaciones, permisos o endpoints para cumplir SOLID.

## Controles permanentes

- `npm run validate:layers`: analiza sintaxis TypeScript, dependencias inversas, transporte directo, estados y tamaño. Aplica un máximo absoluto de 2000 líneas a módulos `.ts` y `.tsx`.
- `npm run audit:layers`: inventario completo, incluidos hooks locales dentro de presentación. `-- --json` devuelve datos estructurados.
- Las excepciones del baseline se redujeron de 16 a 3 componentes por tamaño: `GestionProductos`, `GobernanzaFormFieldsInner` y `ParametrosGobernanza`. Ninguno supera 2000 líneas. No quedan excepciones por dependencias inversas.

El [inventario reproducible](INVENTARIO_CAPAS_FRONTEND.md) muestra los módulos que requieren seguimiento. Los hooks locales siguen separando lógica de JSX aunque estén junto a su dominio visual; mover una carpeta por sí solo no mejora responsabilidades.

## Límites de la revisión

Los indicadores sintácticos no certifican toda la aplicación ni equivalencia funcional completa. Hooks como `useInventario`, `useParametrosGobernanza` y `useGestionProductos` conservan muchas responsabilidades y merecen una descomposición posterior por casos de uso, con pruebas específicas antes de alterar su coordinación. Esta revisión evita una reescritura de sus reglas.

Las comprobaciones se ejecutan con red simulada en las pruebas; no constituyen una prueba manual completa del navegador ni de integraciones productivas. El resultado final de compilación, pruebas y TypeScript se informa junto a la entrega.

## Resultado final en master

- Inventario: 1571 módulos; cero HTTP directo en presentación, dependencias inversas o módulos mayores de 2000 líneas. Ningún `.tsx` supera ocho llamadas a `useState`.
- Compilación de producción y validación de capas: aprobadas. La compilación conserva advertencias por chunks grandes.
- Suite completa: 1333 de 1334 pruebas aprobadas. El fallo es anterior a esta revisión: la fixture de equivalencia espera `getPerfilSeguridadListarBancosWompi`, mientras el servicio utiliza el catálogo de bancos de Colombia. No se alteró el endpoint vigente para satisfacer una fixture antigua.
- TypeScript global: pendiente, con 165 diagnósticos. La revisión no deja la base completa libre de errores de tipos; los registros están en `reports/revision-capas-types-master.log`.
- No se hicieron commit, push ni despliegue como parte de la entrega.
