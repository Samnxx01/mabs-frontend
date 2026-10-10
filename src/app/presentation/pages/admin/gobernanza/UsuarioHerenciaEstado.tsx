import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/app/services/api';
import { normalizePublicIdForApi } from '@/app/utils/entityPublicId';

type Props = { tenantSuperAdminId: string; usuarioId: string };

/** Dice si el usuario elegido ya tiene herencia activa en su tenant SuperAdmin. */
export function UsuarioHerenciaEstado({ tenantSuperAdminId, usuarioId }: Props): React.ReactElement | null {
  const [estado, setEstado] = useState<{ cargando: boolean; total: number | null }>({ cargando: false, total: null });
  const [recarga, setRecarga] = useState(0);
  const [sincronizando, setSincronizando] = useState(false);

  const sincronizar = async (): Promise<void> => {
    setSincronizando(true);
    try {
      const res: any = await apiFetch('/api/config/permisos/creacion/admin/tenant/global/sincronizar-usuario', {
        method: 'POST',
        body: { usuarioId: normalizePublicIdForApi(usuarioId) },
      });
      toast.success(String(res?.msg || 'Herencia sincronizada desde la regla del usuario.'));
      setRecarga((n) => n + 1);
    } catch (error: any) {
      toast.error(String(error?.message || 'No se pudo sincronizar la herencia del usuario.'));
    } finally {
      setSincronizando(false);
    }
  };

  useEffect(() => {
    if (!tenantSuperAdminId || !usuarioId) { setEstado({ cargando: false, total: null }); return undefined; }
    let activo = true;
    setEstado({ cargando: true, total: null });
    const qs = new URLSearchParams({
      soloActivos: 'true',
      soloMios: 'false',
      usuarioId: normalizePublicIdForApi(usuarioId),
      tenantSuperTenant: normalizePublicIdForApi(tenantSuperAdminId),
    });
    apiFetch(`/api/config/permisos/creacion/admin/tenant/global?${qs.toString()}`, { method: 'GET' })
      .then((res: any) => {
        if (!activo) return;
        const filas = [res?.data, res?.items, res?.herencias].find(Array.isArray) as unknown[] | undefined;
        setEstado({ cargando: false, total: (filas ?? []).length });
      })
      .catch(() => { if (activo) setEstado({ cargando: false, total: null }); });
    return () => { activo = false; };
  }, [tenantSuperAdminId, usuarioId, recarga]);

  if (!usuarioId) return null;
  if (estado.cargando) return <p className="text-xs text-muted-foreground">Consultando herencia del usuario…</p>;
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
