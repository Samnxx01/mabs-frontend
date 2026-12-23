import React from 'react';
import { Label } from '@/components/ui/label';
import { useUsuariosNoPrincipales } from './hooks/useUsuariosNoPrincipales';

type Props = {
  /** Tenant SuperAdmin seleccionado: solo se listan los usuarios de ese tenant. */
  tenantSuperAdminId: string;
  /** Se invoca al elegir (o limpiar) un usuario; recibe su id o '' si se limpia. */
  onChange?: (usuarioId: string) => void;
  disabled?: boolean;
};

/**
 * Select con los usuarios del tenant en árbol (según usuarioprincipalrelaciones); se pueden elegir los que NO están
 * marcados como principales, para tomarlos desde el módulo de reglas. Solo selecciona: no asigna ni modifica nada por sí mismo.
 */
export function UsuariosNoPrincipalesSelect({ tenantSuperAdminId, onChange, disabled = false }: Props): React.ReactElement {
  const { cargando, seleccionado, seleccionar, opciones } = useUsuariosNoPrincipales(tenantSuperAdminId, onChange);

  return (
    <div>
      <Label>Usuarios no principales del tenant</Label>
      <select
        className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
        value={seleccionado}
        disabled={disabled || cargando || !tenantSuperAdminId}
        onChange={(e) => seleccionar(e.target.value)}
      >
        <option value="">
          {!tenantSuperAdminId
            ? 'Primero selecciona un SuperAdmin'
            : cargando
              ? 'Cargando usuarios…'
              : opciones.some((o) => o.seleccionable)
                ? 'Selecciona un usuario'
                : 'No hay usuarios no principales en este tenant'}
        </option>
        {opciones.map((o) => <option key={o.id} value={o.id} disabled={!o.seleccionable}>{o.etiqueta}</option>)}
      </select>
      <p className="mt-1 text-xs text-muted-foreground">
        Los usuarios se muestran en árbol bajo el principal del que dependen; solo se pueden elegir los que no son principales.
      </p>
    </div>
  );
}

export default UsuariosNoPrincipalesSelect;
