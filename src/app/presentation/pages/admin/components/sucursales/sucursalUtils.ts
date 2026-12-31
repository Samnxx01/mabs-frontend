import type { ContenidoSucursal, CorporativoResumen, DepartamentoUbicacion, PuntoVentaSucursal, Sucursal } from '@/app/services/sucursalesService';
import type { CambioSucursal } from '../hooks/useSucursales';

/** Valor del selector para «sin sucursal» (el componente Select no admite vacío). */
export const SIN_SUCURSAL = 'SIN_SUCURSAL';

export const CAMPOS_TEXTO_SUCURSAL = [
  { clave: 'nombre', etiqueta: 'Nombre', maximo: 100 },
  { clave: 'responsable', etiqueta: 'Responsable', maximo: 120 },
  { clave: 'direccion', etiqueta: 'Dirección', maximo: 200 },
  { clave: 'telefono', etiqueta: 'Teléfono', maximo: 40 },
] as const;

/** Opción de un selector de ubicación. `fueraCatalogo` marca un valor guardado que ya no existe en el catálogo. */
export type OpcionUbicacion = { valor: string; fueraCatalogo: boolean };

/** Agrega el valor guardado si no está en la lista, para no perderlo al editar una sucursal antigua. */
const conValorActual = (nombres: string[], actual: string): OpcionUbicacion[] => {
  const opciones = nombres.map((valor) => ({ valor, fueraCatalogo: false }));
  const limpio = actual.trim();
  return limpio && !nombres.includes(limpio) ? [{ valor: limpio, fueraCatalogo: true }, ...opciones] : opciones;
};

/**
 * Departamentos del catálogo parametrizado más el guardado si ya no figura.
 * EN: Catalog departments plus the stored value when missing.
 */
export const opcionesDepartamento = (catalogo: DepartamentoUbicacion[], actual: string): OpcionUbicacion[] =>
  conValorActual(catalogo.map((d) => d.nombre), actual);

/**
 * Municipios del departamento elegido más la ciudad guardada si ya no figura.
 * EN: Cities of the selected department plus the stored value when missing.
 */
export const opcionesCiudad = (catalogo: DepartamentoUbicacion[], departamento: string, actual: string): OpcionUbicacion[] =>
  conValorActual(catalogo.find((d) => d.nombre === departamento)?.ciudades ?? [], actual);

/**
 * Cambios al elegir departamento: la ciudad se conserva solo si pertenece al nuevo departamento.
 * EN: On department change, keep the city only if it belongs to the new department.
 */
export const cambioDepartamento = (catalogo: DepartamentoUbicacion[], departamento: string, ciudadActual: string) => {
  const ciudades = catalogo.find((d) => d.nombre === departamento)?.ciudades ?? [];
  return { departamento, ciudad: ciudades.includes(ciudadActual) ? ciudadActual : '' };
};

export const borradorSucursal = (base?: Sucursal | null): ContenidoSucursal => ({
  nombre: base?.nombre ?? '',
  direccion: base?.direccion ?? '',
  ciudad: base?.ciudad ?? '',
  departamento: base?.departamento ?? '',
  telefono: base?.telefono ?? '',
  responsable: base?.responsable ?? '',
  corporativoId: base?.corporativoId ?? null,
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

/** Texto de un corporativo en los selectores: razón social y NIT. EN: Corporate label for pickers. */
export const etiquetaCorporativo = (c: CorporativoResumen) => (c.nit ? `${c.nombre} · NIT ${c.nit}` : c.nombre);

/** Sucursales donde se puede crear un punto de venta: activas en su última versión. EN: Active branches for new registers. */
export const sucursalesParaPuntoVenta = (sucursales: Sucursal[]) =>
  sucursales.filter((s) => s.estado === 'ACTIVO').map((s) => ({ id: s.codigo, nombre: `${s.codigo} · ${s.nombre}` }));

/**
 * Bodegas relacionadas con la sucursal que además siguen activas (y visibles para la empresa).
 * EN: Warehouses linked to the branch that are still active.
 */
export const bodegasDeSucursal = (sucursal: Sucursal | undefined, activas: { id: string; nombre: string }[]) => {
  const relacionadas = new Set((sucursal?.bodegas ?? []).map((b) => b.bodegaId));
  return activas.filter((b) => relacionadas.has(b.id));
};
