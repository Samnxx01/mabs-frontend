import type { InventarioCausalAjuste } from '@/app/services/inventarioService';
import { useCausalAjusteSelect } from '@/app/hooks/inventario/useCausalAjusteSelect';
import InventarioCatalogoDinamicoSelect from './inventario-ajuste/InventarioCatalogoDinamicoSelect';
import InventarioCausalAjusteFormSubmodal from './inventario-ajuste/InventarioCausalAjusteFormSubmodal';

type InventarioCausalAjusteSelectProps = {
  value: string;
  onChange: (codigo: string, causal?: InventarioCausalAjuste) => void;
  disabled?: boolean;
  label?: string;
  refreshKey?: number;
};

/**
 * Capas y carga:
 * - Carga: directa (import estático) desde InventarioAjustesTab; la pestaña solo se monta cuando está activa.
 * - Componente → hook (hooks/inventario/useCausalAjusteSelect) → service (services/inventarioService#listarCausalesAjuste) → cliente HTTP único (services/api).
 * - Peticiones: GET /api/inventario/ajustes/causales (solo activas), al montar, a través de InventarioCatalogoDinamicoSelect.
 * - Recarga: refreshKey del padre o registro desde el submodal. Caché: NO EXISTE (el submodal de alta está montado cerrado y no pide nada).
 */
export default function InventarioCausalAjusteSelect({
  value,
  onChange,
  disabled = false,
  label = 'Causal',
  refreshKey = 0,
}: InventarioCausalAjusteSelectProps): React.ReactElement {
  const { submodalOpen, setSubmodalOpen, internalRefresh, loadOptions, handleCreada, buscarCausal } = useCausalAjusteSelect();

  return (
    <>
      <InventarioCatalogoDinamicoSelect
        label={label}
        value={value}
        onChange={(codigo) => {
          const causal = buscarCausal(codigo);
          onChange(codigo, causal);
        }}
        options={[]}
        disabled={disabled}
        placeholder="Selecciona causal"
        refreshKey={refreshKey + internalRefresh}
        loadOptions={loadOptions}
        onRegistrarManual={() => setSubmodalOpen(true)}
      />
      <InventarioCausalAjusteFormSubmodal
        open={submodalOpen}
        onOpenChange={setSubmodalOpen}
        onGuardada={handleCreada}
      />
    </>
  );
}
