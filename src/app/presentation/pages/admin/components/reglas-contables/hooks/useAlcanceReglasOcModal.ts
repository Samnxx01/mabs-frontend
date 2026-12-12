import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import inventarioService from '@/app/services/inventarioService';
import reglasContablesService, { type AmbitoReglaContable, type CatalogoCodigo, type TenantAlcanceImpuesto } from '@/app/services/reglasContablesService';
import { errorMessage, AlcanceReglasOcModalProps } from './alcanceReglasOcModalTipos';
import { useAlcanceFormulario } from '@/app/hooks/useAlcanceFormulario';
import { useInventarioRealtime } from '@/app/hooks/inventario/useInventarioRealtime';
import { useAjustarAlCambiar } from '../../../hooks/useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de AlcanceReglasOcModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useAlcanceReglasOcModal(props: AlcanceReglasOcModalProps) {
  const { open, onOpenChange, onSaved } = props;
  const capacidad = useAlcanceFormulario(open);
  const [dirty, setDirty] = useState(false);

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


  // Al abrir: descarta cambios sin guardar durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([cargar, open], () => { if (open) setDirty(false); }, { incluirMontaje: true });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    if (open) void cargar();
  }, [cargar, open]);


  const guardar = async (): Promise<void> => {
    if (capacidad.loading || !capacidad.puedeParametrizar) return;
    try {
      setSaving(true);
      await inventarioService.actualizarConfigCompras({
        recepcionAutomatica,
        ambitosReglaImpuesto: seleccionados,
        codigoDianImpuesto,
        // La seleccion tambien incluye reglas y catalogos existentes de otros propietarios.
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

  const marcarTenant = (id: string, marcado: boolean) => {
    setDirty(true);
    capacidad.marcarSucio(true);
    setTenantsCompartidos(prev => marcado ? [...new Set([...prev, id])] : prev.filter(valor => valor !== id));
  };
  const marcarAmbito = (codigo: string, marcado: boolean) => {
    setDirty(true);
    capacidad.marcarSucio(true);
    setSeleccionados(prev => marcado ? [...new Set([...prev, codigo])] : prev.filter(valor => valor !== codigo));
  };
  useInventarioRealtime(evento => {
    if (!open || saving || !evento.scopes.some(scope => ['configuracion', 'catalogos', '*'].includes(scope))) return;
    if (dirty) {
      toast.info('El alcance cambio en otra sesion. Tus cambios sin guardar se conservan.', { toastId: 'alcance-contable-remoto' });
      return;
    }
    return cargar();
  });
  return {
    guardar,
    catalogo,
    tributos,
    codigoDianImpuesto,
    setCodigoDianImpuesto: (codigo: string) => { setDirty(true); setCodigoDianImpuesto(codigo); },
    seleccionados,
    marcarAmbito,
    tenants,
    tenantsCompartidos,
    marcarTenant,
    loading: loading || capacidad.loading,
    puedeParametrizar: capacidad.puedeParametrizar,
    saving,
  };
}
