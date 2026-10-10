import React, { useEffect, useMemo, useState } from 'react';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/app/providers/AuthProvider';
import { getJerarquiaUsuarios, type JerarquiaUsuarioNivelApiRow } from '@/app/services/tenantUsuariosService';

type Props = {
  /** Tenant SuperAdmin seleccionado: solo se listan los usuarios de ese tenant. */
  tenantSuperAdminId: string;
  /** Se invoca al elegir (o limpiar) un usuario; recibe su id o '' si se limpia. */
  onChange?: (usuarioId: string) => void;
  disabled?: boolean;
};

type UsuarioFila = JerarquiaUsuarioNivelApiRow & { usuarioPrincipalRol?: boolean };

const idDe = (u: UsuarioFila): string => String(u.iud || u._id || u.id || '').trim();

/**
 * Select con los usuarios del tenant que NO están marcados como principales, para poder tomarlos (elegirlos)
 * desde el módulo de reglas. Solo selecciona: no asigna ni modifica nada por sí mismo.
 */
export function UsuariosNoPrincipalesSelect({ tenantSuperAdminId, onChange, disabled = false }: Props): React.ReactElement {
  const [usuarios, setUsuarios] = useState<UsuarioFila[]>([]);
  const [cargando, setCargando] = useState(false);
  const [seleccionado, setSeleccionado] = useState('');
  // El usuario de la propia sesión (JWT) no se lista, igual que los principales.
  const { user } = useAuth();
  const correoSesion = String((user as any)?.correo || '').trim().toLowerCase();

  useEffect(() => {
    let activo = true;
    setSeleccionado('');
    onChange?.('');
    if (!tenantSuperAdminId) { setUsuarios([]); return undefined; }
    setCargando(true);
    // forceRefresh: la lista general se cachea unos segundos y no debe mostrar como "no principal" a quien se acaba de marcar.
    getJerarquiaUsuarios({ forceRefresh: true })
      .then((res) => {
        if (!activo) return;
        // Un principal solo se lista si es el de la propia sesión (JWT); el resto de principales no. Quien no es
        // principal y es la propia sesión tampoco se lista.
        const esSesion = (u: UsuarioFila): boolean =>
          Boolean(correoSesion) && String(u.correo || u.email || '').trim().toLowerCase() === correoSesion;
        const esListable = (u: UsuarioFila): boolean => (u.usuarioPrincipalRol === true ? esSesion(u) : !esSesion(u));
        const filas = (res?.usuariosPorNivel?.sa ?? []) as UsuarioFila[];
        setUsuarios(
          filas.filter((u) =>
            u.estado !== false
            && esListable(u)
            && String(u.tenantSuperAdminId || '') === tenantSuperAdminId),
        );
      })
      .catch(() => { if (activo) setUsuarios([]); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tenantSuperAdminId]);

  const opciones = useMemo(
    () => usuarios
      .map((u) => ({ id: idDe(u), etiqueta: `${u.nombre ? `${u.nombre} · ` : ''}${u.correo || u.email || idDe(u)}` }))
      .filter((o) => o.id),
    [usuarios],
  );

  return (
    <div>
      <Label>Usuarios no principales del tenant</Label>
      <select
        className="mt-1 h-10 w-full rounded-md border border-input bg-background px-3 text-sm text-foreground"
        value={seleccionado}
        disabled={disabled || cargando || !tenantSuperAdminId}
        onChange={(e) => {
          setSeleccionado(e.target.value);
          onChange?.(e.target.value);
        }}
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
