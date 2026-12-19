import Precarga from '@/app/presentation/components/common/Precarga';
import { rowId, useListadoTenantGlobales } from './hooks/useListadoTenantGlobales';
import { useLocation } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2, RefreshCw, Shield } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import ParametrosGobernanza from './ParametrosGobernanza';
import { GOBERNANZA_TIPO_SECTION_REGLAS_TG } from './gobernanza/gobernanzaActionIds';
export type { TenantGlobalListRow } from './hooks/useListadoTenantGlobales';

const REGLAS_TENANT_GLOBAL_ENDPOINT_IDS = [
  'tenant-crear-global-reglas',
  'tenant-listar-reglas',
  'tenant-actualizar-global-reglas',
  'tenant-desactivar-global-reglas',
  'tenant-eliminar-global-reglas',
];

/**
 * Solo la tabla de **tenant globales** autorizados por el API (sin formularios de reglas).
 * Reutilizable en `ReglasTenantAdmin` u otras pantallas.
 */
export function ReglasTenantGlobalesLista() {
  const { loading, error, filtered, actor, query, setQuery, loadTenantGlobales } = useListadoTenantGlobales();
  const sesionListadoPlataforma = Boolean(String(actor?.tenantSuperAdminId || '').trim()) && !actor?.tenantGlobalId && !actor?.tenantCorporativoId;

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="flex items-center gap-2 text-xl">
          <Shield className="h-5 w-5 text-primary" />
          Tenant globales (alcance reglas)
        </CardTitle>
        <CardDescription>
          Cada fila es un <strong>tenant global</strong> (documento TG). No es un listado de cuentas SuperAdmin: el API
          filtra qué TGs ves según tu JWT.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground"
          role="note"
        >
          <span className="font-medium text-foreground">Regla de negocio (servidor): </span>
          {sesionListadoPlataforma ? (
            <>
              Con sesión de plataforma, solo entran TGs con fila en <strong>TenantJerarquiaCounter</strong> (corporativo +
              tenant global en counter) dentro de tu árbol autorizado.
            </>
          ) : (
            <>
              Con <strong>tenantGlobal</strong> o <strong>tenantCorporativo</strong> en el JWT, el listado se acota al
              corporativo / alcance que resuelve el servidor.
            </>
          )}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Input
            placeholder="Filtrar por id, etiqueta, corporativo o tenant global padre…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="max-w-xl"
            aria-label="Filtro de tenant globales"
          />
          <Button type="button" variant="outline" size="sm" onClick={() => void loadTenantGlobales()} disabled={loading}>
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}
            Actualizar listado
          </Button>
        </div>

        {actor ? (
          <p className="text-xs text-muted-foreground">
            Sesión: rol <span className="font-mono">{actor.rol || '—'}</span>
            {actor.tenantGlobalId ? (
              <>
                {' · '}
                TG (JWT): <span className="font-mono">{actor.tenantGlobalId}</span>
              </>
            ) : null}
            {actor.tenantCorporativoId ? (
              <>
                {' · '}
                TC: <span className="font-mono">{actor.tenantCorporativoId}</span>
              </>
            ) : null}
            {sesionListadoPlataforma && !actor.tenantGlobalId ? (
              <span className="text-muted-foreground">
                {' '}
                — Las filas de la tabla son <strong>tenant globales</strong>, no entradas de SuperAdmin.
              </span>
            ) : null}
          </p>
        ) : null}

        {error ? <p className="text-sm text-destructive">{error}</p> : null}

        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tenant global</TableHead>
                <TableHead className="hidden md:table-cell">Padre (TG)</TableHead>
                <TableHead>Corporativo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground"><Precarga variante="seccion" mensaje="Cargando" /></TableCell>
                </TableRow>
              ) : filtered.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-muted-foreground">
                    No hay tenant globales para tu alcance actual. Revisa counters/jerarquía o tu JWT.
                  </TableCell>
                </TableRow>
              ) : (
                filtered.map((r) => {
                  const id = rowId(r);
                  return (
                    <TableRow key={id}>
                      <TableCell>
                        <div className="font-medium">{r.label || id}</div>
                        <div className="font-mono text-xs text-muted-foreground">{id}</div>
                      </TableCell>
                      <TableCell className="hidden font-mono text-xs md:table-cell">
                        {r.tenantGlobalAdmin || '—'}
                      </TableCell>
                      <TableCell className="max-w-[220px] truncate text-sm">{r.corporativo || '—'}</TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Menú dinámico: operaciones de reglas **por tenant global** publicadas en gobernanzaModuloConfigs
 * cuyo tipo (gobernanzaModuloTipos) tiene section «reglas-tg». Nada de endpoints quemados: al
 * parametrizar un nuevo formulario (crear/listar/actualizar/desactivar) aparece aquí solo.
 */
export function ReglasTenantGlobalOperaciones() {
  const { pathname } = useLocation();
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Operaciones · reglas por tenant global</CardTitle>
        <CardDescription>
          Crear, listar, actualizar o desactivar reglas asociadas a un tenant global destino (no la regla DIOS de
          plataforma).
        </CardDescription>
      </CardHeader>
      <CardContent className="px-0 pb-0 pt-2">
        <ParametrosGobernanza
          mode="full"
          initialSection="reglas"
          lockedSection="reglas"
          inlineModuloSlug="reglas-tg"
          shellVariant="compact"
          enableCardDesignEditor={false}
          menuPath={pathname}
          operacionesHub
          tipoSection={GOBERNANZA_TIPO_SECTION_REGLAS_TG}
          allowedEndpointIds={REGLAS_TENANT_GLOBAL_ENDPOINT_IDS}
        />
      </CardContent>
    </Card>
  );
}

/**
 * Página completa: tabla de tenant globales + operaciones TG. Para DIOS puro usar `ReglasTenantSuperAdmin`.
 */
export default function ReglasTenantGlobal() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-4 md:p-6">
      <ReglasTenantGlobalesLista />
      <ReglasTenantGlobalOperaciones />
    </div>
  );
}
