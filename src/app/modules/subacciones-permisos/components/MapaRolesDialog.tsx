import Precarga from '@/app/presentation/components/common/Precarga';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { useMapaRoles } from '../hooks/useMapaRoles';
export function MapaRolesDialog() {
  const [abierto, setAbierto] = useState(false);
  const vm = useMapaRoles(abierto);
  return <Dialog open={abierto} onOpenChange={setAbierto}>
    <DialogTrigger asChild><Button variant="outline">Mapa de las tres fuentes de roles</Button></DialogTrigger>
    <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
      <DialogHeader><DialogTitle>Mapa completo de roles</DialogTitle>
        <DialogDescription>Roles MABS, globales y corporativos, activos e inactivos, con sus relaciones y acciones asignadas.</DialogDescription>
      </DialogHeader>
      {vm.error ? <p role="alert" className="text-destructive">{vm.error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Input value={vm.busqueda} onChange={e => vm.setBusqueda(e.target.value)} placeholder="Buscar rol, fuente, codigo o tenant" className="flex-1" />
        <Button onClick={vm.descargar} disabled={vm.cargando || Boolean(vm.error) || !vm.roles.length}>Descargar mapa JSON</Button>
      </div>
      <p className="text-sm">{vm.cargando ? <Precarga variante="linea" mensaje="Cargando mapa" /> : vm.roles.length + ' roles en total'} ? {['roles', 'rolesGlobales', 'rolesCorporativos'].map(f => f + ': ' + vm.roles.filter(r => r.fuente === f).length).join(' ? ')}</p>
      <div className="overflow-auto"><table className="w-full text-sm">
        <thead><tr>{['Fuente / Rol', 'Estado', 'Tenant / Ambito', 'Rol padre', 'Modo / Alcance', 'Acciones'].map(t => <th key={t} className="p-2 text-left">{t}</th>)}</tr></thead>
        <tbody>{vm.filtrados.map(r => <tr key={r.fuente + ':' + r.id} className="border-t">
          <td className="p-2"><strong>{r.nombre}</strong><div>{r.fuente}</div><div>{r.codigo}</div></td>
          <td className="p-2">{r.estado === false ? 'Inactivo' : 'Activo'}</td>
          <td className="p-2 break-all">{r.tenantCorporativo ? 'Corporativo: ' + r.tenantCorporativo : r.tenantGlobal ? 'Global: ' + r.tenantGlobal : r.tenantSuperAdmin ? 'SuperAdmin: ' + r.tenantSuperAdmin : 'Plataforma'}</td>
          <td className="p-2 break-all">{r.rolPadre || 'Sin padre'}</td>
          <td className="p-2">{r.modoAutorizacion || r.tipoAlcance || 'Acciones del rol'}</td>
          <td className="p-2">{r.acciones?.length ?? 0}</td>
        </tr>)}</tbody>
      </table></div>
    </DialogContent>
  </Dialog>;
}
