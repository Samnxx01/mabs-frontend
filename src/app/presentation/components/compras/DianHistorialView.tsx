/**
 * Historial de versiones de la configuración DIAN (solo lectura, §10.6 y §12.3 punto 5). Sin lógica.
 * Reutiliza `admin/DataTable` (sin footer) en vez de armar su propia tabla (§0).
 * EN: DIAN configuration version history (read-only).
 */
import { Badge } from '@/components/ui/badge';
import { DataTable } from '@/app/presentation/components/admin/DataTable';
import type { VersionVista } from '@/app/services/compras/dianConfigService';
import { SkeletonFilas } from './CompraUi';

export default function DianHistorialView({ versiones, cargando }: { versiones: VersionVista[]; cargando: boolean }): React.ReactElement {
  if (cargando) return <SkeletonFilas />;
  return (
    <DataTable
      minWidth="0"
      minHeight="0"
      hideFooter
      columns={[
        { field: 'version', headerName: 'Revisión', render: (v: VersionVista) => <span className="font-medium">v{v.version}</span> },
        { field: 'emisorNit', headerName: 'NIT emisor' },
        { field: 'activa', headerName: 'Estado', render: (v: VersionVista) => <Badge variant={v.activa === false ? 'secondary' : 'default'}>{v.activa === false ? 'Inactiva' : 'Activa'}</Badge> },
        { field: 'ambiente', headerName: 'Ambiente' },
        { field: 'vigenteDesdeTexto', headerName: 'Vigente desde' },
        { field: 'creadaTexto', headerName: 'Guardada' },
        { field: 'vigente', headerName: '', render: (v: VersionVista) => (v.vigente ? <Badge>Vigente</Badge> : null) },
      ]}
      // DataTable exige `id` por fila: la versión es única dentro de la configuración.
      data={versiones.map((v) => ({ ...v, id: String(v.version) }))}
      emptyMessage="Aún no hay configuraciones guardadas."
    />
  );
}
