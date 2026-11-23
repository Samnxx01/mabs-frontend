import { Button } from '@/components/ui/button';
import { Database, Layers, Plus, RefreshCw } from 'lucide-react';
import type { ContenedorParametrizacionEstado } from '@/app/presentation/pages/admin/hooks/useContenedorParametrizacion';

/** Sección de contenedores de tenant (ContenedorEncabezado); solo pinta con el estado que le entrega `useContenedorParametrizacion`. */
export function ContenedorEncabezado({ estado }: { estado: ContenedorParametrizacionEstado }): React.ReactElement {
  const { cargarTenant, abrirCrearContenedor, abrirParametrizar, tenantId, cargandoContenedores } = estado;
  return (
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Layers className="w-6 h-6 text-primary" />
          <div>
            <h1 className="text-xl font-semibold text-foreground">Contenedores por Tenant</h1>
            <p className="text-sm text-muted-foreground">
              Parametriza contenedores y sus conexiones de base de datos por tenant global
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={abrirParametrizar}>
            <Database className="w-4 h-4 mr-1 text-success" />
            Parametrizar BD
          </Button>
          {tenantId && (
            <>
              <Button variant="outline" size="sm" onClick={() => cargarTenant(tenantId)} disabled={cargandoContenedores}>
                <RefreshCw className={`w-4 h-4 mr-1 ${cargandoContenedores ? 'animate-spin' : ''}`} />
                Actualizar
              </Button>
              <Button size="sm" onClick={abrirCrearContenedor} className="bg-primary hover:bg-primary text-button-foreground">
                <Plus className="w-4 h-4 mr-1" />
                Nuevo contenedor
              </Button>
            </>
          )}
        </div>
      </div>
  );
}
