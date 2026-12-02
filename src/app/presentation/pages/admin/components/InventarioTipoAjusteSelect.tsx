import type { InventarioTipoAjuste } from '@/app/services/inventarioService';
import { useTipoAjusteSelect } from '@/app/hooks/inventario/useTipoAjusteSelect';
import InventarioCatalogoDinamicoSelect from './inventario-ajuste/InventarioCatalogoDinamicoSelect';
import InventarioTipoAjusteFormSubmodal from './inventario-ajuste/InventarioTipoAjusteFormSubmodal';

type InventarioTipoAjusteSelectProps = {
  value: string;
  onChange: (codigo: string, tipo?: InventarioTipoAjuste) => void;
  disabled?: boolean;
  label?: string;
  refreshKey?: number;
};

/**
 * Capas y carga:
 * - Carga: directa (import estático) desde InventarioAjustesTab; la pestaña solo se monta cuando está activa.
 * - Componente → hook (hooks/inventario/useTipoAjusteSelect) → service (services/inventarioService#listarTiposAjusteAdmin) → cliente HTTP único (services/api).
 * - Peticiones: GET /api/inventario/ajustes/tipos/admin (todos, activos e inactivos), al montar, a través de InventarioCatalogoDinamicoSelect.
 * - Recarga: refreshKey del padre o registro desde el submodal. Caché: NO EXISTE (el submodal de alta está montado cerrado y no pide nada).
 */
export default function InventarioTipoAjusteSelect({
  value,
  onChange,
  disabled = false,
  label = 'Tipo ajuste',
  refreshKey = 0,
}: InventarioTipoAjusteSelectProps): React.ReactElement {
  const { submodalOpen, setSubmodalOpen, internalRefresh, loadOptions, handleCreado, buscarTipo } = useTipoAjusteSelect();

  return (
    <>
      <InventarioCatalogoDinamicoSelect
        label={label}
        value={value}
        onChange={(codigo) => {
          const tipo = buscarTipo(codigo);
          onChange(codigo, tipo);
        }}
        options={[]}
        disabled={disabled}
        placeholder="Selecciona tipo de ajuste"
        refreshKey={refreshKey + internalRefresh}
        loadOptions={loadOptions}
        onRegistrarManual={() => setSubmodalOpen(true)}
      />
      <InventarioTipoAjusteFormSubmodal
        open={submodalOpen}
        onOpenChange={setSubmodalOpen}
        onGuardado={handleCreado}
      />
    </>
  );
}
