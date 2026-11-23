import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import inventarioService from '@/app/services/inventarioService';
import reglasContablesService, { type AmbitoReglaContable, type CatalogoCodigo, type TenantAlcanceImpuesto } from '@/app/services/reglasContablesService';
import { errorMessage, AlcanceReglasOcModalProps } from './alcanceReglasOcModalTipos';

/**
 * Estado, efectos y acciones de AlcanceReglasOcModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useAlcanceReglasOcModal(props: AlcanceReglasOcModalProps) {
  const { open, onOpenChange, onSaved } = props;

  const [catalogo, setCatalogo] = useState<AmbitoReglaContable[]>([]);

  const [tributos, setTributos] = useState<CatalogoCodigo[]>([]);

  const [codigoDianImpuesto, setCodigoDianImpuesto] = useState('01');

  const [seleccionados, setSeleccionados] = useState<string[]>([]);

  const [recepcionAutomatica, setRecepcionAutomatica] = useState(false);

  const [tenants, setTenants] = useState<TenantAlcanceImpuesto[]>([]);

  const [tenantsCompartidos, setTenantsCompartidos] = useState<string[]>([]);

  const [loading, setLoading] = useState(false);

  const [saving, setSaving] = useState(false);


  const cargar = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      const [config, ambitos, catalogoTributos, tenantsAlcance] = await Promise.all([
        inventarioService.obtenerConfig(),
        reglasContablesService.listarAmbitosActivos(),
        reglasContablesService.listarCatalogoCodigos('DIAN_TRIBUTOS'),
        reglasContablesService.listarTenantsAlcanceImpuesto(),
      ]);
      setRecepcionAutomatica(config?.compras?.recepcionAutomatica === true);
      setSeleccionados(
        Array.isArray(config?.compras?.ambitosReglaImpuesto)
          ? config.compras.ambitosReglaImpuesto
          : []
      );
      setTenants(tenantsAlcance);
      setTenantsCompartidos(
        Array.isArray(config?.reglasContables?.tenantsCompartidos)
          ? config.reglasContables.tenantsCompartidos
          : []
      );
      setCatalogo(ambitos);
      setTributos(catalogoTributos.filter(
        (item) => String(item?.metadata?.lista || '') === '5'
          && item?.metadata?.chargeIndicator !== false
      ));
      setCodigoDianImpuesto(String(config?.compras?.codigoDianImpuesto || '01'));
    } catch (error) {
      toast.error(errorMessage(error, 'No se pudo cargar el alcance de órdenes de compra.'));
    } finally {
      setLoading(false);
    }
  }, []);


  useEffect(() => {
    if (open) void cargar();
  }, [cargar, open]);


  const guardar = async (): Promise<void> => {
    try {
      setSaving(true);
      await inventarioService.actualizarConfigCompras({
        recepcionAutomatica,
        ambitosReglaImpuesto: seleccionados,
        codigoDianImpuesto,
        // Un solo tenant marcado equivale a no compartir; el backend lo guarda vacío.
        tenantsCompartidosReglas: tenantsCompartidos,
      });
      toast.success(
        seleccionados.length
          ? 'Alcance de reglas para órdenes de compra actualizado.'
          : 'Alcance dinámico habilitado: se mostrarán todas las reglas.'
      );
      onSaved(seleccionados);
      onOpenChange(false);
    } catch (error) {
      toast.error(errorMessage(error, 'No se pudo guardar el alcance de órdenes de compra.'));
    } finally {
      setSaving(false);
    }
  };

  return {
    guardar,
    catalogo,
    tributos,
    codigoDianImpuesto,
    setCodigoDianImpuesto,
    seleccionados,
    setSeleccionados,
    tenants,
    tenantsCompartidos,
    setTenantsCompartidos,
    loading,
    saving,
  };
}
