# Refactorización por casos de uso en master

Se atendieron los tres pendientes solicitados: descomposición de hooks, diagnósticos TypeScript y componentes extensos. Trabajo sobre `master`, conservando los cambios existentes y sin modificar el backend.

## Hooks compuestos

| Fachada | Antes | Ahora | Responsabilidades separadas |
|---|---:|---:|---|
| `useInventario` | 1981 | 855 | SKU, catálogos, bodegas, movimientos/comprobantes/ajustes |
| `useParametrosGobernanza` | 1460 | 1028 | Navegación, catálogo corporativo, sincronización, herencias, recursos, selección de reglas |
| `useGestionProductos` | 1079 | 436 | Datos, catálogos, media, edición/guardado |

Se mantienen las interfaces públicas, solicitudes y permisos existentes. Las extracciones conservan la coordinación entre operaciones y los cierres diferidos de gobernanza. El tamaño es un indicador, no una certificación automática de SOLID.

## Componentes extensos

| Componente | Antes | Ahora |
|---|---:|---:|
| `GestionProductos.tsx` | 1765 | 166 |
| `GobernanzaFormFieldsInner.tsx` | 1984 | 695 |
| `ParametrosGobernanza.tsx` | 836 | 649 |

Los nuevos subcomponentes y renderizadores viven en carpetas `components` para evitar su registro automático como páginas. Todos quedan por debajo del umbral de 800 líneas. El baseline queda vacío, sin aumentar ningún límite.

## TypeScript y regresiones

Se conservaron `strict`, `noUnusedLocals` y `noUnusedParameters`. Se completaron contratos existentes de respuestas, identificadores, callbacks y formularios; no se añadieron exclusiones ni comentarios para ignorar diagnósticos.

Además de los contratos, se corrigieron referencias e integraciones que el compilador reveló: mapa de usuarios TG ocultado por una variable local, propiedades de formularios de gobernanza, filtro compartido de bypass que faltaba importar, selección de dirección de ajuste y composición visual de PopoverDescription con `asChild`. Una prueba nueva reproduce la jerarquía SA/TG/TC que fallaba.

La fixture bancaria se actualizó al catálogo vigente `bancos-colombia`; se conservó el servicio y su endpoint. El arnés de pantallas permite ejecutar los subcomponentes extraídos y las pruebas estructurales reconocen modelos producidos por hooks.

El inventario analiza 1594 módulos y no detecta HTTP directo en presentación, dependencias inversas ni archivos superiores a 2000 líneas. La regeneración del manifiesto no pierde ningún endpoint asociado a las vistas originales.

## Validación

Validación global aprobada: TypeScript sin diagnósticos, 1342/1342 pruebas, compilación de producción correcta y control de capas con cero excepciones. La compilación conserva advertencias por chunks grandes. Los registros completos quedan en `reports/types-casos-uso-final.log`, `reports/casos-uso-tests-final.log` y `reports/casos-uso-build-final.log`.

No se hizo commit, push ni despliegue. La verificación automatizada no sustituye una sesión manual completa en navegador con integraciones productivas.
