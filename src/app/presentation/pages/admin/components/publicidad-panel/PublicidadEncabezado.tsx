import { Megaphone, Plus, RefreshCw, SlidersHorizontal } from 'lucide-react';
import { GovernedButton, PUBLICIDAD_ACTION_IDS } from '@/app/presentation/actions';
import type { PublicidadPanelEstado } from '@/app/presentation/pages/admin/hooks/usePublicidadPanel';

type Props = Pick<PublicidadPanelEstado, 'fetchData' | 'abrirNuevo' | 'loading' | 'submitting' | 'setTiposDialogAbierto'>;

/** Sección de Publicidad (PublicidadEncabezado); solo pinta con el estado que le entrega `usePublicidadPanel`. */
export function PublicidadEncabezado({ fetchData, abrirNuevo, loading, submitting, setTiposDialogAbierto }: Props) {
  return (
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-medium text-primary">
            <Megaphone className="h-4 w-4" />
            Panel administrativo
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Publicidad</h1>
          <p className="text-sm text-muted-foreground">
            Crea y activa el contenido que se mostrara en el modal publico.
          </p>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
        <GovernedButton
          actionId={PUBLICIDAD_ACTION_IDS.CREATE_RECORD}
          id="btn-nueva-publicidad"
          type="button"
          size="sm"
          onClick={abrirNuevo}
          title="Crear una publicidad nueva"
          className="w-full sm:w-auto"
        >
          <Plus className="h-4 w-4" />
          Nueva publicidad
        </GovernedButton>

        <GovernedButton
          actionId={PUBLICIDAD_ACTION_IDS.MANAGE_TYPES}
          id="btn-parametrizar-tipos"
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setTiposDialogAbierto(true)}
          title="Administrar el catalogo de tipos de publicidad"
          className="w-full sm:w-auto"
        >
          <SlidersHorizontal className="h-4 w-4" />
          Tipos de publicidad
        </GovernedButton>

        <GovernedButton
          actionId={PUBLICIDAD_ACTION_IDS.REFRESH_LIST}
          id="btn-refrescar-publicidades"
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void fetchData()}
          disabled={loading || submitting}
          className="w-full sm:w-auto"
        >
          <RefreshCw className={loading ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
          Actualizar
        </GovernedButton>
        </div>
      </div>
  );
}
