import Precarga from '@/app/presentation/components/common/Precarga';
import { Plus } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { catalogoAjusteUi } from './inventarioAjusteCatalogStyles';
import { MODO_REGISTRO_MANUAL } from './inventarioAjusteCatalogConstants';
import { useCatalogoDinamicoOptions, type CatalogoDinamicoOption } from '@/app/hooks/inventario/useCatalogoDinamicoOptions';

export type { CatalogoDinamicoOption };

type InventarioCatalogoDinamicoSelectProps = {
  label: string;
  value: string;
  onChange: (codigo: string, option?: CatalogoDinamicoOption) => void;
  options: CatalogoDinamicoOption[];
  loading?: boolean;
  disabled?: boolean;
  placeholder?: string;
  refreshKey?: number;
  onRegistrarManual?: () => void;
  loadOptions?: () => Promise<CatalogoDinamicoOption[]>;
};

/**
 * Capas y carga:
 * - Carga: directa (import estático) desde los selectores de tipo y de causal de ajuste.
 * - Componente → hook (hooks/inventario/useCatalogoDinamicoOptions) → loadOptions recibido por props. Service propio: NO EXISTE.
 * - Peticiones: las que haga loadOptions, al montar.
 * - Recarga: cambio de refreshKey o de loadOptions. Caché: NO EXISTE.
 */
export default function InventarioCatalogoDinamicoSelect({
  label,
  value,
  onChange,
  options: optionsProp,
  loading: loadingProp = false,
  disabled = false,
  placeholder = 'Selecciona una opción',
  refreshKey = 0,
  onRegistrarManual,
  loadOptions,
}: InventarioCatalogoDinamicoSelectProps): React.ReactElement {
  const { options, loading } = useCatalogoDinamicoOptions({
    value,
    onChange,
    options: optionsProp,
    loading: loadingProp,
    refreshKey,
    loadOptions,
  });

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-foreground">{label}</Label>
        {onRegistrarManual ? (
          <button
            type="button"
            className={catalogoAjusteUi.linkAction}
            onClick={onRegistrarManual}
            disabled={disabled || loading}
          >
            <Plus className="mr-1 inline h-3 w-3" />
            Registrar manualmente
          </button>
        ) : null}
      </div>
      <Select
        value={value || undefined}
        onValueChange={(codigo) => {
          if (codigo === MODO_REGISTRO_MANUAL) {
            onRegistrarManual?.();
            return;
          }
          const option = options.find((item) => item.codigo === codigo);
          onChange(codigo, option);
        }}
        disabled={disabled || loading || options.length === 0}
      >
        <SelectTrigger className={catalogoAjusteUi.input}>
          <SelectValue placeholder={loading ? <Precarga variante="linea" mensaje="Cargando" /> : placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((item) => (
            <SelectItem key={item.codigo} value={item.codigo}>
              {item.nombre}
              {item.extra ? ` (${item.extra})` : ''}
            </SelectItem>
          ))}
          {onRegistrarManual ? (
            <SelectItem value={MODO_REGISTRO_MANUAL}>Registrar manualmente…</SelectItem>
          ) : null}
        </SelectContent>
      </Select>
    </div>
  );
}
