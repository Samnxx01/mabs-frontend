import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import inventarioService, { type InventarioProveedor } from '@/app/services/inventarioService';
import reglasContablesService, { type CatalogoCodigo } from '@/app/services/reglasContablesService';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

/** Dominio del catálogo `catalogosDian` con las responsabilidades fiscales (Lista 48 del RUT). */
const DOMINIO_RESPONSABILIDADES = 'DIAN_RESPONSABILIDADES';
/** Códigos que admite la DIAN para facturación electrónica. */
export const RESPONSABILIDADES_OFICIALES = ['O-13', 'O-15', 'O-23', 'O-47', 'R-99-PN'] as const;
/** Comodín excluyente: solo corresponde cuando no aplica ninguna de las otras cuatro. */
const RESPONSABILIDAD_COMODIN = 'R-99-PN';

const errMsg = (e: unknown, f: string) => (e instanceof Error ? e.message.replace(/^\[\d+\]\s*/, '') : f);

type Opciones = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  proveedor: InventarioProveedor | null;
};

/**
 * Hook del diálogo de responsabilidades fiscales DIAN de un proveedor (lógica movida tal cual desde
 * `ProveedorResponsabilidadesModal.tsx`).
 *
 * Capas y carga:
 * - Lo usa `presentation/pages/admin/components/ProveedorResponsabilidadesModal.tsx`, que se abre desde `Proveedores.tsx`.
 * - Componente → este hook → `inventarioService#listarResponsabilidadesProveedor` (GET /api/inventario/compras/proveedores/{id}/responsabilidades)
 *   y `#guardarResponsabilidadesProveedor` (PUT, mismo path); `reglasContablesService#listarCatalogoCodigos` y `#sembrarCatalogoCodigosOficiales`
 *   (catálogo DIAN) → cliente HTTP único.
 * - Orden de peticiones: al abrir el diálogo, catálogo DIAN y responsabilidades asignadas en paralelo (Promise.all); guardar y
 *   sembrar el catálogo oficial son acciones del usuario; tras sembrar se vuelve a cargar todo.
 * - Recarga: la dispara abrir el diálogo o cambiar de proveedor; no hay caché ni socket.
 * - Estados que entrega: `loading` (carga), `saving`, `seeding`, `catalogoOficial`, `seleccion`, `confirmadoRut`; los errores se
 *   avisan con toast (no hay estado de error). Al cerrar no cancela peticiones en curso: NO EXISTE limpieza al desmontar.
 */
export function useProveedorResponsabilidades({ open, onOpenChange, proveedor }: Opciones) {
  const [catalogo, setCatalogo] = useState<CatalogoCodigo[]>([]);
  const [seleccion, setSeleccion] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [confirmadoRut, setConfirmadoRut] = useState(false);

  const proveedorId = String(proveedor?._id || (proveedor as { iud?: string } | null)?.iud || '');

  const cargar = useCallback(async (): Promise<void> => {
    if (!proveedorId) return;
    setLoading(true);
    try {
      const [codigos, asignadas] = await Promise.all([
        reglasContablesService.listarCatalogoCodigos(DOMINIO_RESPONSABILIDADES),
        inventarioService.listarResponsabilidadesProveedor(proveedorId),
      ]);
      setCatalogo(codigos);
      setSeleccion(asignadas.map((a) => a.responsabilidadCodigo));
    } catch (e) {
      toast.error(errMsg(e, 'No se pudieron cargar las responsabilidades fiscales.'));
      setCatalogo([]);
      setSeleccion([]);
    } finally {
      setLoading(false);
    }
  }, [proveedorId]);

  // Al abrir (o cambiar de proveedor): desconfirma el RUT durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([cargar, open, proveedorId], () => { if (open && proveedorId) setConfirmadoRut(false); }, { incluirMontaje: true });
  useEffect(() => {
    if (!open || !proveedorId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    void cargar();
  }, [cargar, open, proveedorId]);

  const catalogoOficial = useMemo(
    () => RESPONSABILIDADES_OFICIALES
      .map((codigo) => catalogo.find((item) => item.codigo.toUpperCase() === codigo))
      .filter((item): item is CatalogoCodigo => Boolean(item)),
    [catalogo]
  );

  const toggle = (codigo: string): void => {
    setSeleccion((prev) => {
      if (prev.includes(codigo)) return prev.filter((c) => c !== codigo);
      if (codigo === RESPONSABILIDAD_COMODIN) return [RESPONSABILIDAD_COMODIN];
      return [...prev.filter((c) => c !== RESPONSABILIDAD_COMODIN), codigo];
    });
  };

  const cargarCatalogoOficial = async (): Promise<void> => {
    try {
      setSeeding(true);
      const { msg } = await reglasContablesService.sembrarCatalogoCodigosOficiales();
      toast.success(msg || 'Catálogo oficial DIAN cargado.');
      await cargar();
    } catch (e) {
      toast.error(errMsg(e, 'No se pudo cargar el catálogo oficial DIAN.'));
    } finally {
      setSeeding(false);
    }
  };

  const guardar = async (): Promise<void> => {
    if (!proveedorId) return;
    if (!seleccion.length) {
      toast.warning('Selecciona una responsabilidad o R-99-PN cuando no aplique ninguna de las otras cuatro.');
      return;
    }
    if (!confirmadoRut) {
      toast.warning('Confirma que verificaste la selección con el RUT vigente del proveedor.');
      return;
    }
    try {
      setSaving(true);
      const { msg } = await inventarioService.guardarResponsabilidadesProveedor(proveedorId, seleccion);
      toast.success(msg || 'Responsabilidades fiscales actualizadas.');
      onOpenChange(false);
    } catch (e) {
      toast.error(errMsg(e, 'No se pudieron guardar las responsabilidades fiscales.'));
    } finally {
      setSaving(false);
    }
  };

  return {
    proveedorId,
    catalogoOficial,
    seleccion,
    loading,
    saving,
    seeding,
    confirmadoRut,
    setConfirmadoRut,
    toggle,
    cargarCatalogoOficial,
    guardar,
  };
}
