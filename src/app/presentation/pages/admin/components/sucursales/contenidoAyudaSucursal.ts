/**
 * Contenido de la ayuda del formulario «Nueva sucursal / nueva versión», fiel a lo que hace el backend
 * (`services/sucursales/sucursalService.js`, `helpers/sucursales/sucursal.js`, `helpers/versionado/versionesVigentes.js`).
 * Sin React: solo datos.
 * EN: Help content of the branch form, matching backend behaviour.
 */
export interface AyudaBloqueSucursal {
  titulo: string;
  puntos: string[];
}

export const AYUDA_SUCURSAL: AyudaBloqueSucursal[] = [
  {
    titulo: 'Para qué sirve una sucursal',
    puntos: [
      'Agrupa los puntos de venta (cajas) de una sede física y les dice de qué bodegas pueden vender.',
      'Una caja no puede abrir turno si no está asignada a una sucursal operativa que tenga relacionada la bodega de esa caja.',
      'Las políticas de caja pueden aplicarse por sucursal (pestaña «Alcance»).',
      'En el POS electrónico, el código de la sucursal se informa a la DIAN como ubicación de la caja.',
    ],
  },
  {
    titulo: 'Corporativo',
    puntos: [
      'Toda sucursal activa queda asociada a un corporativo (la empresa registrada con razón social y NIT).',
      'Si no eres super usuario, no eliges: se usa siempre el corporativo de tu empresa. Si tu empresa no tiene uno, no podrás guardar una sucursal activa.',
      'El super usuario elige cualquier corporativo activo y no se valida contra el de su empresa.',
      'Desactivar una sucursal conserva el corporativo que tenía.',
    ],
  },
  {
    titulo: 'Código y nombre',
    puntos: [
      'Código: obligatorio, de 2 a 40 caracteres: letras, números, guion o guion bajo. Se guarda en mayúsculas.',
      'El código no se puede cambiar después de crear la sucursal y no puede repetirse en la empresa.',
      'Nombre: obligatorio, máximo 100 caracteres.',
    ],
  },
  {
    titulo: 'Datos de contacto',
    puntos: [
      'Responsable (máx. 120), dirección (máx. 200) y teléfono (máx. 40): opcionales e informativos.',
      'Departamento y ciudad se eligen del catálogo geográfico ya parametrizado (el mismo de las bodegas). Primero el departamento; la ciudad muestra solo sus municipios.',
      'Al cambiar de departamento, la ciudad se borra si no pertenece al nuevo. Se guarda el nombre, como antes.',
      'Si una sucursal antigua tiene un valor que ya no está en el catálogo, aparece marcado «no está en el catálogo» para conservarlo o corregirlo.',
    ],
  },
  {
    titulo: 'Vigencia',
    puntos: [
      'Vigente desde: si se deja vacío, rige desde el momento de guardar. Con una fecha futura, la versión anterior sigue rigiendo hasta esa fecha.',
      'Vigente hasta: si se deja vacío, no vence. Debe ser posterior a «Vigente desde».',
      'La sucursal está operativa solo si la versión que rige está activa y dentro de su vigencia. Al vencer, sus cajas ya no pueden abrir turno.',
    ],
  },
  {
    titulo: 'Bodegas relacionadas',
    puntos: [
      'Marque las bodegas de las que venden las cajas de esta sucursal. Solo se ofrecen bodegas activas.',
      'Una bodega pertenece a una sola sucursal activa: si ya está relacionada con otra, el guardado se rechaza.',
      'Para abrir turno, la bodega de la caja debe estar marcada aquí.',
      'Al desactivar la sucursal se conservan las bodegas que tenía, sin volver a validarlas.',
    ],
  },
  {
    titulo: 'Sucursal activa',
    puntos: [
      'Apagado: la sucursal deja de estar operativa y sus cajas no pueden abrir turno.',
      'Los turnos ya abiertos no se cierran solos.',
      'Para mover una caja a otra sucursal, la caja no debe tener un turno abierto.',
    ],
  },
  {
    titulo: 'Motivo, versiones e historial',
    puntos: [
      'El motivo es obligatorio (máx. 500 caracteres) y queda en el historial y en la auditoría.',
      'Nada se sobrescribe: cada guardado crea una versión nueva encadenada con un hash a la anterior.',
      'Si otra persona guardó la sucursal mientras usted la editaba, el guardado se rechaza: recargue y vuelva a intentar.',
    ],
  },
];
