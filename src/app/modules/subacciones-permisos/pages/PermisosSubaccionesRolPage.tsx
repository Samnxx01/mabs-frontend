import Precarga from '@/app/presentation/components/common/Precarga';
import { MapaRolesDialog } from '../components/MapaRolesDialog';
import React from 'react';
import { Loader2, RefreshCw, ShieldAlert } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { SubaccionesFormularioCard } from '../components/SubaccionesFormularioCard';
import { useSubaccionesPermisos } from '../hooks/useSubaccionesPermisos';
import type { FiltroEstadoSubaccion, FuenteRol } from '../types/subacciones.types';

const FUENTES: Array<{ value: FuenteRol; label: string }> = [
  { value: 'roles', label: 'Roles MABS (super admin / tenant)' },
  { value: 'rolesGlobales', label: 'Roles globales' },
  { value: 'rolesCorporativos', label: 'Roles corporativos' },
];

const FILTROS: Array<{ value: FiltroEstadoSubaccion; label: string }> = [
  { value: 'TODAS', label: 'Todas' },
  { value: 'CON_HERENCIA', label: 'Con herencia relacionada' },
  { value: 'DENTRO_TECHO', label: 'Dentro del techo configurado' },
  { value: 'FUERA_TECHO', label: 'Fuera del techo configurado' },
  { value: 'BLOQUEADA', label: 'Bloqueadas' },
  { value: 'HEREDADA', label: 'Sin bloqueo adicional' },
  { value: 'SIN_ACCION_EN_ROL', label: 'Sin acción en el rol' },
];

/**
 * Pantalla para parametrizar, por rol, qué sub-acciones (APIs que consume el frontend) quedan bloqueadas.
 *
 * Las reglas solo RESTRINGEN dentro de lo que el rol ya tiene permitido por vista y verbo; nunca conceden
 * permisos nuevos. Solo el super usuario puede usarla. Si el servidor tiene apagada la bandera
 * `SUBACCIONES_ROL_ACTIVO`, los cambios se guardan pero el motor de acceso todavía no los aplica (se avisa).
 */
export default function PermisosSubaccionesRolPage(): React.ReactElement {
  const vm = useSubaccionesPermisos();
  const { matriz } = vm;
  const sinResultados = Boolean(matriz) && vm.formulariosFiltrados.length === 0 && vm.sinFormularioFiltradas.length === 0;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div>
        <h1 className="text-2xl font-semibold">Permisos por sub-acción</h1>
        <p className="text-sm text-muted-foreground">
          Bloquea APIs concretas a un rol. Solo restringe dentro de lo que el rol ya tiene permitido; sin regla se hereda el permiso actual.
        </p>
      </div>

      {matriz && !matriz.activoEnMotor ? (
        <Alert>
          <ShieldAlert className="h-4 w-4" />
          <AlertTitle>El motor todavía no aplica estas reglas</AlertTitle>
          <AlertDescription>
            Los cambios se guardan, pero no tendrán efecto hasta encender <code>SUBACCIONES_ROL_ACTIVO</code> en el servidor.
          </AlertDescription>
        </Alert>
      ) : null}

      <MapaRolesDialog />
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full space-y-1 sm:w-64">
          <span className="text-xs font-medium text-muted-foreground">Tipo de rol</span>
          <Select disabled={vm.guardando !== null} value={vm.fuente} onValueChange={(v) => vm.setFuente(v as FuenteRol)}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {FUENTES.map((f) => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="w-full space-y-1 sm:w-72">
          <span className="text-xs font-medium text-muted-foreground">Rol</span>
          <Select value={vm.rolId} onValueChange={vm.seleccionarRol} disabled={vm.guardando !== null || vm.cargandoRoles || vm.roles.length === 0}>
            <SelectTrigger>
              <SelectValue placeholder={vm.cargandoRoles ? <Precarga variante="linea" mensaje="Cargando roles" /> : 'Elige un rol'} />
            </SelectTrigger>
            <SelectContent>
              {vm.roles.map((r) => (
                <SelectItem key={r.id} value={r.id}>
                  {r.nombre}{r.ambito ? ` · ${r.ambito.slice(-6)}` : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <Button variant="outline" onClick={() => void vm.recargar()} disabled={vm.guardando !== null || !vm.rolId || vm.cargandoMatriz}>
          <RefreshCw className={`mr-2 h-4 w-4 ${vm.cargandoMatriz ? 'animate-spin' : ''}`} />
          Recargar
        </Button>
      </div>

      {vm.cargandoMatriz && !matriz ? (
        <div className="flex min-h-[200px] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : null}

      {!vm.rolId && !vm.cargandoMatriz ? (
        <p className="text-sm text-muted-foreground">Elige un rol para ver y parametrizar sus sub-acciones.</p>
      ) : null}

      {matriz?.relaciones ? <Alert><AlertTitle>Techo y herencias relacionadas</AlertTitle><AlertDescription>{matriz.relaciones.aviso}<br />{matriz.relaciones.herencias.length} herencias configuradas ? Marco: {matriz.relaciones.marcoId || 'No asociado'} ? Plantilla: {matriz.relaciones.herenciaClienteId || 'No asociada'}</AlertDescription></Alert> : null}
      {matriz ? (
        <>
          <div className="space-y-2">
            <Button variant="outline" onClick={vm.descargarMatriz} disabled={vm.cargandoMatriz || vm.guardando !== null}>Descargar APIs y relaciones del rol</Button>
            <Button onClick={() => void vm.permitirTodas()} disabled={vm.guardando !== null || vm.cargandoMatriz || matriz.totales.bloqueadas === 0}>
              {vm.guardando === 'TODAS' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Permitir todas las APIs del rol ({matriz.totales.bloqueadas} bloqueadas)
            </Button>
            <p className="text-xs text-muted-foreground">Retira todos los bloqueos del rol seleccionado, incluidos los ocultos por filtros. Conserva sus acciones, el techo y la herencia. No cambia la activacion del motor.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline">{matriz.totales.apis} API(s)</Badge>
            <Badge variant="destructive">{matriz.totales.bloqueadas} bloqueada(s)</Badge>
            <Badge variant="secondary">{matriz.totales.sinAccionEnRol} sin acción en el rol</Badge>
            <div className="ml-auto flex w-full flex-wrap gap-2 sm:w-auto">
              <Input
                className="w-full sm:w-64"
                placeholder="Buscar por path, verbo o etiqueta"
                value={vm.busqueda}
                onChange={(e) => vm.setBusqueda(e.target.value)}
              />
              <Select value={vm.filtroEstado} onValueChange={(v) => vm.setFiltroEstado(v as FiltroEstadoSubaccion)}>
                <SelectTrigger className="w-full sm:w-52"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {FILTROS.map((f) => <SelectItem key={f.value} value={f.value}>{f.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          {vm.formulariosFiltrados.map((f) => (
            <SubaccionesFormularioCard
              key={f.rutaId}
              titulo={f.name || f.path || 'Formulario'}
              descripcion={[f.path, f.component].filter(Boolean).join(' · ')}
              apis={f.apis}
              guardando={vm.guardando}
              onAlternar={(api) => void vm.alternarBloqueo(api)}
            />
          ))}

          {vm.sinFormularioFiltradas.length > 0 ? (
            <SubaccionesFormularioCard
              titulo="APIs sin formulario vinculado"
              descripcion="Aún no están vinculadas a una vista, por eso no se pueden agrupar por formulario."
              apis={vm.sinFormularioFiltradas}
              guardando={vm.guardando}
              onAlternar={(api) => void vm.alternarBloqueo(api)}
            />
          ) : null}

          {sinResultados ? (
            <p className="text-sm text-muted-foreground">Ninguna sub-acción coincide con la búsqueda o el filtro.</p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
