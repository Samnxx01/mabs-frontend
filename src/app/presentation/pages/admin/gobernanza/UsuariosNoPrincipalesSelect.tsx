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
 * Select con los usuarios del tenant que NO están marcados como principales, para poder tomarlos (elegirlos)
 * desde el módulo de reglas. Solo selecciona: no asigna ni modifica nada por sí mismo.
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
              : opciones.length
                ? 'Selecciona un usuario'
                : 'No hay usuarios no principales en este tenant'}
        </option>
        {opciones.map((o) => <option key={o.id} value={o.id}>{o.etiqueta}</option>)}
      </select>
      <p className="mt-1 text-xs text-muted-foreground">
        Solo se listan los usuarios del tenant que no están marcados como principales.
      </p>
    </div>
  );
}

export default UsuariosNoPrincipalesSelect;
