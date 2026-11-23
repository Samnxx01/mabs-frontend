import type { MigrationStatus } from '@/app/services/contenedorParametrizacionService';
import { MIGRATION_BADGE } from '@/app/presentation/pages/admin/hooks/contenedorParametrizacionTipos';

/** Badge del estado de migración de una conexión de BD de contenedor. */
export function migBadgeFor(status: MigrationStatus) {
  const b = MIGRATION_BADGE[status];
  return (
    <span className={`inline-flex text-xs px-2 py-0.5 rounded font-medium ${b.cls}`}>
      {b.label}
    </span>
  );
}
