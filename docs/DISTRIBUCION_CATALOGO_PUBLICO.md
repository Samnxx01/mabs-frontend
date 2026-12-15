# Distribución del catálogo público

Implementación sobre frontend `master`. Backend verificado sobre `main`, sin modificaciones. Se respetó la aclaración de realizar únicamente distribución, sin cambiar reglas ni comportamiento.

## Responsabilidades

- `presentation/pages/productos/Productos.tsx`: JSX, composición de tarjetas, controles y formato visual de títulos.
- `hooks/productos/publico/useProductosPantalla.ts`: estado, URL, valores derivados y acciones de navegación/carrito.
- `hooks/productos/publico/useCargaCatalogoPublico.ts`: efectos de carga, recarga por eventos, mensajes y actualización de estado.
- `services/catalogoProductosVista.ts`: búsqueda, orden, selección de categorías, paginación local y payload vigente del carrito.
- `services/productosService.ts`: transporte y mapeo existentes, sin cambios.

Se conserva el orden de hooks y efectos. No se cambiaron precios, validaciones, permisos, consultas padre/hijas, orden de resultados, paginación de doce, textos, reinicios de página ni manejo de errores.

## Verificación

Se añadió una fixture del componente original y seis pruebas que ejecutan el código anterior y el nuevo con hooks y servicios reales, simulando únicamente los bordes externos. Comparan árbol visual, HTTP, mensajes y acciones:

1. Carga, precios finales y paginación de doce.
2. Búsqueda con tildes, orden, URL y reinicio de página.
3. Categoría padre/hijas, consultas y deduplicación.
4. Carrito y navegación cuando se requiere color.
5. Recarga y errores.
6. Respuestas concurrentes con el comportamiento original.

TypeScript y compilación de producción pasan. La suite completa aprueba 1348/1348 pruebas, incluidas las seis equivalencias. El validador de capas pasa sin excepciones. El manifiesto generado de endpoints conserva exactamente el contenido anterior. Se actualizó una prueba estructural existente para admitir la desestructuración de un modelo producido por un hook, manteniendo la prohibición de estado, efectos y HTTP en las vistas evaluadas.

## Alcance conservado

Esta redistribución mejora la separación y permite probar cada responsabilidad; no se atribuye una mejora de rendimiento de consultas a mover código. Las solicitudes redundantes, paginación de servidor y protección contra respuestas obsoletas documentadas en la revisión siguen fuera de esta entrega, conforme a la instrucción de solo distribución. No se corrigieron silenciosamente esas conductas ni se modificó el backend.

Registros de verificación: `reports/catalogo-distribucion-types-despues.log`, `reports/catalogo-distribucion-build.log` y `reports/catalogo-distribucion-tests.log`. No se hizo commit, push ni despliegue.
