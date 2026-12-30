/**
 * Contenido de ayuda de los flujos de reglas contables (reglas, tipos, tarifas, ámbitos, códigos DIAN, alcance) y de
 * reglas de venta. Dato puro, redactado a partir de las validaciones reales de `server-mabs/src/services/contabilidad`
 * y de su OpenAPI.
 * EN: Help content for accounting-rule flows (pure data, mirrors backend rules).
 */
import type { BloqueAyuda } from './tipos';

/** Modal «Parametrización de reglas contables». */
export const AYUDA_REGLAS_CONTABLES: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'Impuestos, retenciones, márgenes y reglas comerciales por tenant. Las reglas activas se usan al calcular precios y totales de productos y órdenes de compra.',
    ],
  },
  {
    titulo: 'Cómo se arma una regla',
    puntos: [
      'Código y nombre: obligatorios; el código no cambia después.',
      'Tipo de regla: clasifica la regla (IVA, retención, margen…) y le hereda su código DIAN.',
      'Tarifa: obligatoria; es el porcentaje que se aplica.',
      'Base de cálculo: COSTO, SUBTOTAL_COMERCIAL, IMPUESTO, PRECIO_FINAL o VALOR_IVA.',
      'Ámbito: indica si la regla aplica en compra, venta o ambos.',
    ],
  },
  {
    titulo: 'Tenants y baja',
    puntos: [
      'Al crearla se registra en cada tenant seleccionado, siempre incluido el actual.',
      'Desactivar es una baja lógica: la regla deja de ofrecerse, pero los registros históricos se conservan.',
      'Cada cambio queda auditado.',
    ],
  },
];

/** Diálogo «Eliminar / Desactivar regla». */
export const AYUDA_ELIMINAR_REGLA: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué pasa',
    puntos: [
      'Una regla del sistema no se elimina: se desactiva.',
      'Una regla propia se da de baja y deja de ofrecerse en productos y órdenes nuevas.',
      'Revisa los productos que la tenían asignada: la baja no la retira de ellos automáticamente.',
    ],
  },
];

/** Modal y submodal de «Tipos de regla contable». */
export const AYUDA_TIPOS_REGLA_CONTABLE: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'La clasificación de las reglas: IVA, retención, margen y demás.',
      'Código y nombre son obligatorios; el código es único y no cambia al editar.',
      'Las reglas heredan el código DIAN del tipo.',
    ],
  },
  {
    titulo: 'Desactivar',
    puntos: [
      'Es una baja lógica y no comprueba si el tipo está en uso: revisa antes las reglas que lo usan.',
    ],
  },
];

/** Modal y submodal de «Tarifas (%)». */
export const AYUDA_TARIFAS_REGLA: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'Porcentajes predefinidos (IVA 19 %, margen 30 %…) para asignar rápido a las reglas.',
      'Código y nombre son obligatorios; el valor debe estar entre 0 y 100.',
    ],
  },
  {
    titulo: 'Al cambiar el valor',
    puntos: [
      'El nuevo valor se sincroniza en las reglas que usan la tarifa, en la misma operación.',
      'Desactivar es una baja lógica y no comprueba si la tarifa está en uso.',
    ],
  },
];

/** Modal y submodal de «Tipos de ámbito comercial». */
export const AYUDA_AMBITOS_REGLA: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'Los ámbitos que indican si una regla aplica en compra, venta, ambos u otro flujo de tu operación.',
      'Código y nombre son obligatorios; el código no cambia al editar.',
      'Debe autorizarse al menos un tenant.',
    ],
  },
  {
    titulo: 'Desactivar',
    puntos: [
      'Es una baja lógica y no comprueba si el ámbito está en uso.',
    ],
  },
];

/** Modal «Códigos DIAN (tributos y retenciones)». */
export const AYUDA_CODIGOS_DIAN: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'El catálogo global de códigos del Anexo 20 de la DIAN. Cada código define su lista DIAN y si suma (impuesto) o resta (retención) al total.',
      'Las reglas contables heredan esos datos al seleccionar el código.',
    ],
  },
  {
    titulo: 'Cuidado',
    puntos: [
      'El catálogo es global: un cambio afecta a todos los tenants.',
      'Cargar los códigos oficiales inserta solo los que falten; no pisa los existentes.',
    ],
  },
];

/** Modal «Alcance de reglas para órdenes de compra». */
export const AYUDA_ALCANCE_REGLAS_OC: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué define',
    puntos: [
      'Qué ámbitos de regla se muestran y se aplican en las órdenes de compra.',
      'Sin selección el alcance es dinámico y considera todas las reglas.',
      '«Tributo que calcula la orden»: debe ser un código DIAN de impuesto que sume al total; por defecto 01 (IVA).',
    ],
  },
];

/** Modal «Alcance de reglas para productos». */
export const AYUDA_ALCANCE_REGLAS_PRODUCTOS: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué define',
    puntos: [
      'Qué ámbitos de regla se pueden asignar en el formulario de productos.',
      'Sin selección se muestran todas las reglas activas.',
      'Los códigos de ámbito se guardan en mayúsculas y sin duplicados.',
    ],
  },
];

/** Modal y submodal de «Tipos de regla de venta». */
export const AYUDA_TIPOS_REGLA_VENTA: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué configura',
    puntos: [
      'Solo el concepto de la regla de venta: código, nombre y comportamiento (límite de cantidad, porcentaje o monto fijo).',
      'No guarda números: el porcentaje o la cantidad se asignan en cada producto al marcar la regla.',
      'Cada tipo se crea con «Agregar tipo»; no se generan automáticamente.',
    ],
  },
];
