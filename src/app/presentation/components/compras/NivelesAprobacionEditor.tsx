/**
 * Editores de presentación para aprobadores de devoluciones:
 * - `SelectorRoles`: casillas de roles por nombre (lo usan los niveles y el rol aprobador por defecto).
 * - `NivelesAprobacionEditor`: lista de niveles con roles, mínimo de aprobadores y botones agregar/quitar.
 * Sin lógica de negocio: las transformaciones viven en `utils/compras/nivelesAprobacion`.
 * EN: Presentational editors for approval levels and approver roles.
 */
import { Button } from '@/components/ui/button';
import {
  agregarNivel, alternarRolNivel, cambiarMinimoNivel, quitarNivel, type NivelAprobacion,
} from '@/app/utils/compras/nivelesAprobacion';

type Opcion = { valor: string; etiqueta: string };

interface PropsSelector {
  roles: Opcion[];
  seleccionados: string[];
  onAlternar: (rolId: string) => void;
  cargando?: boolean;
  error?: string | null;
}

/** Casillas de roles; muestra los ids seleccionados que ya no existen para que no se pierdan en silencio. */
export function SelectorRoles({ roles, seleccionados, onAlternar, cargando, error }: PropsSelector): React.ReactElement {
  if (cargando) return <p className="text-xs text-muted-foreground">Cargando roles…</p>;
  if (error) return <p className="text-xs text-destructive">No se pudieron cargar los roles: {error}</p>;
  const huerfanos = seleccionados.filter((id) => !roles.some((r) => r.valor === id));
  if (!roles.length && !huerfanos.length) return <p className="text-xs text-muted-foreground">No hay roles activos disponibles.</p>;
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1">
      {roles.map((r) => (
        <label key={r.valor} className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={seleccionados.includes(r.valor)} onChange={() => onAlternar(r.valor)} />
          <span>{r.etiqueta}</span>
        </label>
      ))}
      {huerfanos.map((id) => (
        <label key={id} className="flex items-center gap-2 text-sm text-muted-foreground" title={id}>
          <input type="checkbox" checked onChange={() => onAlternar(id)} />
          <span>Rol no disponible</span>
        </label>
      ))}
    </div>
  );
}

interface PropsNiveles {
  niveles: NivelAprobacion[];
  roles: Opcion[];
  onCambio: (niveles: NivelAprobacion[]) => void;
  cargandoRoles?: boolean;
  errorRoles?: string | null;
}

export function NivelesAprobacionEditor({ niveles, roles, onCambio, cargandoRoles, errorRoles }: PropsNiveles): React.ReactElement {
  return (
    <div className="space-y-3 md:col-span-2">
      <span className="text-sm font-medium">Niveles de aprobación</span>
      {niveles.length === 0 ? <p className="text-xs text-muted-foreground">Sin niveles. Agregue al menos uno.</p> : null}
      {niveles.map((n, i) => (
        <div key={n.orden} className="space-y-2 rounded-md border border-border p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold">Nivel {n.orden}</span>
            <span className="flex items-center gap-2">
              <label className="flex items-center gap-2 text-sm">
                Mínimo de aprobadores
                <input
                  type="number" min={1} className="h-8 w-16 rounded-md border border-input bg-background px-2 text-sm"
                  value={n.minimoAprobadores} onChange={(e) => onCambio(cambiarMinimoNivel(niveles, i, e.target.value))}
                />
              </label>
              <Button size="sm" variant="outline" onClick={() => onCambio(quitarNivel(niveles, i))}>Quitar nivel</Button>
            </span>
          </div>
          <SelectorRoles
            roles={roles} seleccionados={n.rolIds} cargando={cargandoRoles} error={errorRoles}
            onAlternar={(rolId) => onCambio(alternarRolNivel(niveles, i, rolId))}
          />
        </div>
      ))}
      <Button size="sm" variant="outline" onClick={() => onCambio(agregarNivel(niveles))}>Agregar nivel</Button>
      <p className="text-xs text-muted-foreground">Cada nivel se aprueba en orden; un mismo usuario no puede aprobar dos niveles. Los roles quedan fijados al enviar cada devolución.</p>
    </div>
  );
}
