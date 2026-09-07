import type { AuditoriaResumenCrud } from '@/app/services/reglasContablesService';

export default function AuditoriaResumenCell({ auditoria }: { auditoria?: AuditoriaResumenCrud }): React.ReactElement {
  if (!auditoria) return <span className="text-foreground/70">Registro anterior a auditoría</span>;
  const usuario = auditoria.usuarioCorreo || auditoria.usuarioId?.correo || auditoria.usuarioId?.email
    || auditoria.usuarioId?.nombre || auditoria.usuarioId?.nombreUsuario || auditoria.usuarioId?.nombre_cliente
    || 'Usuario autenticado';
  return (
    <div className="min-w-[10rem] whitespace-normal text-xs leading-5 text-foreground">
      <span className="font-semibold text-primary">{auditoria.ultimaAccion || 'MODIFICAR'}</span>
      <br />{usuario}
      {auditoria.fecha ? <><br />{new Date(auditoria.fecha).toLocaleString('es-CO')}</> : null}
    </div>
  );
}
