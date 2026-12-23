import React from 'react';
import {
  getUsuariosParametrizablesSa,
  requiereSelectorUsuariosSa,
  type DiosReglaSaMeta,
} from './diosReglaAlcanceHelpers';
import { GobernanzaModuloDynamicMultiSelect } from './GobernanzaModuloDynamicMultiSelect';
import { formatSaTenantJerarquiaSelectLabel } from './SaJerarquiaUsuariosPanel';
import { useDiosReglaAlcanceTenants } from './hooks/useDiosReglaAlcanceTenants';

type Props = {

  endpointId: string;

  disabled?: boolean;

  metas: DiosReglaSaMeta[];

  jwtSaId?: string;

  tenantsSel: string[];

  usuariosPorTenantSel: Record<string, string[]>;

  onTenantsChange: (endpointId: string, tenantIds: string[]) => void;

  onUsuariosChange: (endpointId: string, saId: string, userIds: string[]) => void;

  /** Dominio de plataforma por tenant SA (regla o UrlProduction). */
  resolveDominioSa?: (saId: string) => string;

};

export function DiosReglaAlcanceTenantsPanel({

  endpointId,

  disabled = false,

  metas,

  jwtSaId = '',

  tenantsSel,

  usuariosPorTenantSel,

  onTenantsChange,

  onUsuariosChange,

  resolveDominioSa,

}: Props): React.ReactElement {

  const {
    principalIds, opcionesArbolDe, metaById, selectedTenants, dominioAncla, tenantOptionsFiltradas, handleTenantsChange,
    previewAlcances, totalUsuarios,
  } = useDiosReglaAlcanceTenants({
    endpointId, disabled, metas, jwtSaId, tenantsSel, usuariosPorTenantSel,
    onTenantsChange, onUsuariosChange, resolveDominioSa,
  });

  return (

    <div className="space-y-4">

      <GobernanzaModuloDynamicMultiSelect

        id={`${endpointId}-tenants-sa`}

        label="Tenants SuperAdmin *"

        placeholder="Añadir tenant SuperAdmin…"

        options={tenantOptionsFiltradas}

        selected={selectedTenants}

        onSelectedChange={handleTenantsChange}

        disabled={disabled}

        emptyHint={

          jwtSaId

            ? 'Sin opciones en jerarquía (Recargar datos API). Si no eliges ninguno, el servidor usa el tenant del JWT.'

            : 'Sin opciones (Recargar datos API)'

        }

        emptySelectedHint={

          jwtSaId

            ? 'Ningún tenant seleccionado: se usará el tenant SuperAdmin del JWT al guardar.'

            : 'Selecciona al menos un tenant SuperAdmin.'

        }

      />

      {jwtSaId ? (

        <p className="-mt-2 text-xs text-muted-foreground">

          Código jerárquico de la rama SA. Varios tenants solo si comparten el mismo apisDominios.

          {dominioAncla ? (
            <span className="mt-1 block font-mono text-[11px] text-foreground/80">
              Dominio ancla: {dominioAncla}
            </span>
          ) : null}

        </p>

      ) : null}

      {selectedTenants.map((saId) => {

        const meta = metaById.get(saId);

        const tenantLabel = formatSaTenantJerarquiaSelectLabel(meta || { id: saId });

        const usuarios = getUsuariosParametrizablesSa(meta);

        // Con la jerarquía cargada los usuarios salen en árbol (bajo su principal) y se pueden elegir los no principales;
        // sin ella se mantiene la lista del selector del tenant.
        const arbol = opcionesArbolDe(saId).filter((o) => o.seleccionable);
        const userOptions = arbol.length
          ? arbol.map((o) => ({ value: o.id, label: o.etiqueta }))
          : usuarios.filter((u) => !principalIds.has(u.id)).map((u) => ({
            value: u.id,
            label: u.label,
            hint: u.esPrincipal ? 'principal' : undefined,
          }));

        if (!requiereSelectorUsuariosSa(meta) && !arbol.length) {

          if (usuarios.length === 1) {

            return (

              <p key={saId} className="text-[11px] text-muted-foreground">

                {tenantLabel}: usuario único ({usuarios[0].label}).

              </p>

            );

          }

          return null;

        }

        const selectedUsers = usuariosPorTenantSel[saId] ?? [];

        return (

          <div key={saId} className="rounded-md border border-border/60 bg-muted/20 p-3">

            <GobernanzaModuloDynamicMultiSelect

              id={`${endpointId}-usuarios-${saId}`}

              label={`Usuarios · ${tenantLabel}`}

              placeholder="Añadir usuario…"

              options={userOptions}

              selected={selectedUsers}

              onSelectedChange={(userIds) => onUsuariosChange(endpointId, saId, userIds)}

              disabled={disabled}

              emptySelectedHint="Selecciona al menos un usuario para este tenant."

            />

            {!selectedUsers.length ? (

              <p className="mt-1 text-xs text-warning">

                Este tenant tiene varios usuarios: elige al menos uno antes de guardar.

              </p>

            ) : null}

          </div>

        );

      })}

      {previewAlcances.length > 0 ? (

        <p className="text-[11px] text-muted-foreground">

          Alcance en payload: {previewAlcances.length} tenant(s)

          {totalUsuarios > 0 ? ` · ${totalUsuarios} usuario(s) seleccionado(s)` : ''}

        </p>

      ) : null}

    </div>

  );

}

export type { DiosReglaAlcancePayload } from './diosReglaAlcanceHelpers';

