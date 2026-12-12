import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { Button } from '@/components/ui/button';
import { useUsuarioHerencia } from './hooks/useUsuarioHerencia';

type Props = { tenantSuperAdminId: string; usuarioId: string };

/** Dice si el usuario elegido ya tiene herencia activa en su tenant SuperAdmin. */
export function UsuarioHerenciaEstado({ tenantSuperAdminId, usuarioId }: Props): React.ReactElement | null {
  const { estado, sincronizando, sincronizar } = useUsuarioHerencia(tenantSuperAdminId, usuarioId);

  if (!usuarioId) return null;
  if (estado.cargando) return <p className="text-xs text-muted-foreground"><Precarga variante="linea" mensaje="Consultando herencia del usuario" /></p>;
  if (estado.total == null) return <p className="text-xs text-muted-foreground">No se pudo consultar la herencia del usuario.</p>;
  return estado.total > 0
    ? <p className="text-xs text-success-foreground">El usuario tiene {estado.total} herencia(s) activa(s).</p>
    : (
      <div className="flex flex-wrap items-center gap-2">
        <p className="text-xs text-warning-foreground">El usuario no tiene herencia: sincroniza su regla para crearla.</p>
        <Button type="button" size="sm" variant="outline" disabled={sincronizando} onClick={() => void sincronizar()}>
          Sincronizar regla del usuario
        </Button>
      </div>
    );
}

export default UsuarioHerenciaEstado;
