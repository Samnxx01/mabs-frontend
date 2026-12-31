/**
 * Contenido de ayuda de los flujos de cajas, turnos POS y sucursales. Dato puro, redactado a partir de las reglas
 * reales del backend (`posTurnoService`, `reglasCajaService`, `politicaCajaService`, `sucursalService`).
 * EN: Help content for cash-register, POS shift and branch flows (pure data, mirrors backend rules).
 */
import type { BloqueAyuda } from './tipos';

/** Diálogo «Cerrar turno» (POS mostrador y POS electrónico). */
export const AYUDA_CIERRE_TURNO: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué hace',
    puntos: [
      'Cierra tu turno de caja, concilia el efectivo y deja la caja libre para otro turno.',
      'Solo puede cerrarlo el cajero que abrió el turno, y solo si sigue abierto.',
    ],
  },
  {
    titulo: 'Cómo se calcula',
    puntos: [
      'Efectivo esperado = base de apertura + efectivo neto de las ventas del turno (recibido menos cambio entregado).',
      'Diferencia = efectivo contado − efectivo esperado. Negativa es faltante; positiva es sobrante.',
      'Con arqueo ciego la política oculta el esperado y la diferencia: cuenta el dinero y digita lo que hay.',
    ],
  },
  {
    titulo: 'Política de cierre de la caja',
    puntos: [
      'Si la política exige observación, el cierre se rechaza sin ella.',
      'Si la diferencia supera la tolerancia de faltante o sobrante, la política decide: bloquear el cierre, pedir aprobación de un supervisor o exigir una observación.',
      'Los roles autorizados de la política se comparan por nombre de rol del usuario.',
    ],
  },
  {
    titulo: 'Trazabilidad',
    puntos: [
      'El cierre guarda contado, esperado, diferencia, observación, quién cerró y cuándo.',
      'Cada cierre lleva un hash encadenado con el cierre anterior de la caja: no se puede editar después.',
    ],
  },
];

/** Diálogo de activar/desactivar una política de caja. */
export const AYUDA_ESTADO_POLITICA_CAJA: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué hace',
    puntos: [
      'Activa o desactiva la política con efecto inmediato: la vigencia de la nueva versión empieza ahora.',
      'No modifica la versión anterior: crea una versión nueva con el estado elegido.',
      'Si la vigencia «hasta» ya venció, se limpia para que la versión nueva quede vigente.',
    ],
  },
  {
    titulo: 'Motivo y auditoría',
    puntos: [
      'El motivo es obligatorio y queda en el historial junto con el usuario, la fecha, la IP y el hash de la versión.',
      'Si otra persona cambió la política mientras la tenías abierta, el sistema rechaza el cambio: recarga y vuelve a intentar.',
    ],
  },
];

/** Diálogo de historial de versiones (políticas de caja y sucursales). */
export const AYUDA_HISTORIAL_VERSIONES: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué muestra',
    puntos: [
      'Todas las versiones guardadas: número de versión, estado, motivo, usuario, fecha de registro y desde cuándo rige.',
      'Las versiones no se editan ni se borran: cada cambio crea una nueva.',
    ],
  },
  {
    titulo: 'Hash',
    puntos: [
      'El código largo de cada versión es su hash. Se calcula encadenado con la versión anterior, así que cualquier alteración posterior rompe la cadena y se detecta.',
    ],
  },
];

/** Diálogo de cambio de estado o de asignación de caja de una sucursal. */
export const AYUDA_CAMBIO_SUCURSAL: readonly BloqueAyuda[] = [
  {
    titulo: 'Activar o desactivar la sucursal',
    puntos: [
      'El cambio rige desde ahora y se guarda como versión nueva. Las bodegas relacionadas se conservan.',
      'Una sucursal inactiva o fuera de vigencia no es operativa: sus cajas no pueden abrir turno.',
    ],
  },
  {
    titulo: 'Asignar o retirar una caja',
    puntos: [
      'Relaciona el punto de venta con la sucursal. Para cambiarlo, la caja no puede tener un turno abierto.',
      'La sucursal destino debe estar activa y vigente, y la bodega de la caja debe estar relacionada con ella; si no, la caja no podrá abrir turno.',
    ],
  },
  {
    titulo: 'Motivo',
    puntos: [
      'Es obligatorio y queda en la auditoría junto con el usuario, la fecha y la IP.',
    ],
  },
];

/** Alta de un punto de venta (`posCajaService.crear`). */
export const AYUDA_NUEVO_PUNTO_VENTA: readonly BloqueAyuda[] = [
  {
    titulo: 'Qué es',
    puntos: [
      'Un punto de venta es una caja registradora. Sin cajas no se puede abrir turno ni en POS de mostrador ni en POS electrónico, ni dar autorizaciones de caja.',
    ],
  },
  {
    titulo: 'Campos',
    puntos: [
      'Código: obligatorio, se guarda en mayúsculas y no puede repetirse en la empresa (si existe, el servidor responde «Registro duplicado»).',
      'Nombre: obligatorio.',
      'Sucursal: obligatoria. Solo aparecen las sucursales activas de la empresa.',
      'Bodega: la bodega de la que descuenta el inventario. Solo aparecen las bodegas activas relacionadas con la sucursal elegida.',
      'Corporativo: la caja toma el de la sucursal. Si no eres super usuario, la sucursal debe ser del corporativo de tu empresa; si no tiene corporativo, edítela antes.',
    ],
  },
  {
    titulo: 'Después de crearla',
    puntos: [
      'Queda asignada a la sucursal elegida. Puede moverla abajo, en la asignación de puntos de venta, a otra sucursal que tenga su bodega relacionada.',
      'Para abrir turno la sucursal debe estar activa y vigente (operativa), y la bodega de la caja debe estar relacionada con ella.',
      'Una caja con turno abierto no aparece como libre hasta que se cierre el turno.',
    ],
  },
];
