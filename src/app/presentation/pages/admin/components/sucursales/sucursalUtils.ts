import type { ContenidoSucursal, PuntoVentaSucursal, Sucursal } from '@/app/services/sucursalesService';
import type { CambioSucursal } from '../hooks/useSucursales';

/** Valor del selector para «sin sucursal» (el componente Select no admite vacío). */
export const SIN_SUCURSAL = 'SIN_SUCURSAL';

export const CAMPOS_TEXTO_SUCURSAL = [
  { clave: 'nombre', etiqueta: 'Nombre', maximo: 100 },
  { clave: 'responsable', etiqueta: 'Responsable', maximo: 120 },
  { clave: 'direccion', etiqueta: 'Dirección', maximo: 200 },
  { clave: 'telefono', etiqueta: 'Teléfono', maximo: 40 },
  { clave: 'ciudad', etiqueta: 'Ciudad', maximo: 100 },
  { clave: 'departamento', etiqueta: 'Departamento', maximo: 100 },
] as const;

export const borradorSucursal = (base?: Sucursal | null): ContenidoSucursal => ({
  nombre: base?.nombre ?? '',
  direccion: base?.direccion ?? '',
  ciudad: base?.ciudad ?? '',
  departamento: base?.departamento ?? '',
  telefono: base?.telefono ?? '',
  responsable: base?.responsable ?? '',
  bodegas: base?.bodegas?.map((b) => b.bodegaId) ?? [],
  estado: base?.estado ?? 'ACTIVO',
  // Una versión nueva rige desde ya, salvo que se programe.
  vigenciaDesde: null,
  vigenciaHasta: base?.vigenciaHasta && new Date(base.vigenciaHasta) > new Date() ? base.vigenciaHasta : null,
  motivoCambio: '',
});

export const tituloCambio = (cambio: CambioSucursal | null): string => {
  if (!cambio) return '';
  if (cambio.tipo === 'estado') return `${cambio.sucursal.estado === 'ACTIVO' ? 'Desactivar' : 'Activar'} ${cambio.sucursal.nombre}`;
  return `${cambio.caja.nombre}: ${cambio.sucursalCodigo ? `asignar a ${cambio.sucursalCodigo}` : 'retirar sucursal'}`;
};

export const nombresBodegas = (sucursal: Sucursal): string => sucursal.bodegas?.map((b) => b.nombre).join(', ') || 'Sin bodegas';

const tieneBodega = (sucursal: Sucursal | undefined, bodegaId: string) => Boolean(sucursal?.bodegas?.some((b) => b.bodegaId === bodegaId));

/** Qué le falta a la caja para abrir turno; vacío si está lista. */
export const pendienteApertura = (sucursales: Sucursal[], caja: PuntoVentaSucursal): string => {
  const sucursal = sucursales.find((s) => s.codigo === caja.sucursalCodigo);
  if (!sucursal) return 'No puede abrir turno: asígnale una sucursal.';
  if (!sucursal.operativa) return 'No puede abrir turno: la sucursal no está activa o vigente.';
  return tieneBodega(sucursal, caja.bodegaId) ? '' : 'No puede abrir turno: su bodega no está relacionada con la sucursal.';
};

/** Opciones para asignar un punto de venta: las operativas con su bodega, más la que ya tiene asignada. */
export const opcionesAsignacion = (sucursales: Sucursal[], caja: PuntoVentaSucursal) => [
  { id: SIN_SUCURSAL, nombre: 'Sin sucursal' },
  ...sucursales
    .filter((s) => (s.operativa && tieneBodega(s, caja.bodegaId)) || s.codigo === caja.sucursalCodigo)
    .map((s) => ({ id: s.codigo, nombre: `${s.codigo} · ${s.nombre}${s.operativa ? '' : ' (no operativa)'}` })),
];
