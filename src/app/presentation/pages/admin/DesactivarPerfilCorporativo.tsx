import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, ShieldAlert } from 'lucide-react';
import DesactivarRepresentante from './DesactivarRepresentante';
import { useDesactivarPerfilCorporativo } from './hooks/useDesactivarPerfilCorporativo';

export default function DesactivarPerfilCorporativo(): React.ReactElement {
  const {
    loading, submitting, perfiles, selectedPerfilId, setSelectedPerfilId, perfilSeleccionado,
    loadingRepresentantes, representantes, cargarRepresentantes, handleDesactivar,
  } = useDesactivarPerfilCorporativo();

  return (
    <div className="max-w-3xl mx-auto mt-6 border rounded-lg p-6 bg-card shadow-sm">
      <h3 className="text-lg font-semibold flex items-center gap-2">
        <ShieldAlert className="h-5 w-5 text-destructive" />
        Desactivación de Perfil Corporativo
      </h3>
      <p className="text-sm text-muted-foreground mt-2">
        Esta acción realiza eliminación lógica (`estado=false`) del perfil corporativo.
      </p>

      {loading ? (
        <div className="py-8 flex justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-muted-foreground mb-1">
              Perfil corporativo activo
            </label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={selectedPerfilId}
              onChange={(e) => setSelectedPerfilId(e.target.value)}
              disabled={submitting}
            >
              <option value="">Seleccionar perfil</option>
              {perfiles.map((perfil) => {
                const id = String(perfil._id || perfil.iud || '');
                return (
                  <option key={id} value={id}>
                    {perfil.razon_social || id}
                  </option>
                );
              })}
            </select>
          </div>

          {perfilSeleccionado && (
            <div className="text-sm text-muted-foreground bg-muted/40 p-3 rounded-md">
              Perfil seleccionado: <span className="font-medium text-foreground">{perfilSeleccionado.razon_social || selectedPerfilId}</span>
            </div>
          )}

          <Button
            variant="destructive"
            onClick={handleDesactivar}
            disabled={submitting || !selectedPerfilId}
            className="inline-flex items-center gap-2"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Desactivar perfil corporativo
          </Button>

          <div className="border-t pt-4">
            <h4 className="text-sm font-semibold text-foreground">Gestion de representante</h4>
            <p className="mt-1 text-xs text-muted-foreground">
              Administra la baja logica o eliminacion del representante desde esta misma vista.
            </p>

            <div className="mt-3">
              {loadingRepresentantes ? (
                <Precarga variante="seccion" mensaje="Cargando representantes" />
              ) : representantes.length > 0 ? (
                <DesactivarRepresentante
                  idRepresentante={String(representantes[0]?._id || representantes[0]?.iud || '')}
                  representantes={representantes}
                  onSuccess={() => {
                    void cargarRepresentantes();
                  }}
                />
              ) : (
                <div className="rounded-md border border-dashed px-3 py-3 text-sm text-muted-foreground">
                  No hay representantes activos para gestionar.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
