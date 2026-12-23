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

  const id = React.useId();
  // Evita mostrar usuarios del tenant anterior mientras se carga el nuevo.
  const visibles = tenantSuperAdminId && !cargando ? opciones : [];

  return (
    <div>
      <Label htmlFor={id}>Usuarios no principales del tenant</Label>
      <select
        id={id}
        size={Math.min(8, Math.max(2, visibles.length + 1))}
        className="mt-1 w-full [&>option]:py-1 rounded-md border border-input bg-background px-3 text-sm text-foreground"
        value={seleccionado}
        disabled={disabled || cargando || !tenantSuperAdminId}
        onChange={(e) => seleccionar(e.target.value)}
      >
        <option value="">
          {!tenantSuperAdminId
            ? 'Primero selecciona un SuperAdmin'
            : cargando
              ? 'Cargando usuarios…'
              : visibles.some((o) => o.seleccionable)
                ? 'Selecciona un usuario'
                : opciones.length
                  // Hay usuarios en el tenant pero todos son principales (o tu propia sesión): se ven en el árbol, sin poder elegirlos.
                  ? `Los ${opciones.length} usuario(s) del tenant son principales o tu sesión: solo DIOS puede elegirlos`
                  : 'No llegaron usuarios de este tenant en tu alcance (revisa la jerarquía)'}
        </option>
        {visibles.map((o) => <option key={o.id} value={o.id} disabled={!o.seleccionable}>{o.etiqueta}</option>)}
      </select>
      <p className="mt-1 text-xs text-muted-foreground">
        Los usuarios se muestran en árbol bajo el principal del que dependen, con su corporativo. DIOS puede elegir a cualquiera del tenant; el resto, solo a los que no son principales.
      </p>
    </div>
  );
}

export default UsuariosNoPrincipalesSelect;
