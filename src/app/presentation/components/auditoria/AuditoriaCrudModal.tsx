import { History, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import AuditoriaCambiosTable from './AuditoriaCambiosTable';
import { useAuditoriaCrudModal } from './hooks/useAuditoriaCrudModal';
import { nombreActor, AuditoriaCrudModalProps } from './hooks/auditoriaCrudModalTipos';
export type { AuditoriaCrudModalProps } from './hooks/auditoriaCrudModalTipos';

export default function AuditoriaCrudModal(props: AuditoriaCrudModalProps): React.ReactElement {
  const { open, onOpenChange, entidadId, titulo } = props;
  const {
    cargar,
    data,
    accion,
    setAccion,
    pagina,
    setPagina,
    loading,
  } = useAuditoriaCrudModal(props);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-1rem)] max-w-4xl max-h-[92dvh] overflow-hidden border-primary/25 p-4 sm:p-6">
        <DialogHeader><DialogTitle className="flex items-center gap-2 text-foreground"><History className="h-5 w-5 text-primary" />{titulo || 'Historial de auditoría'}</DialogTitle><DialogDescription className="text-primary">Registro inmutable de acciones realizadas sobre este formulario.</DialogDescription></DialogHeader>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Select value={accion} onValueChange={setAccion}><SelectTrigger className="w-full border-primary/30 sm:w-52"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="TODAS">Todas las acciones</SelectItem>{['CREAR','MODIFICAR','DESACTIVAR','REACTIVAR','ELIMINAR','CONSULTAR'].map((a) => <SelectItem key={a} value={a}>{a}</SelectItem>)}</SelectContent></Select>
          <Button type="button" variant="outline" onClick={() => void cargar()} disabled={loading}>{loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCw className="mr-2 h-4 w-4" />}Actualizar</Button>
        </div>
        {entidadId && data.total > 0 ? (
          <section className="grid gap-3 rounded-lg border border-border bg-muted/20 p-3 text-foreground sm:grid-cols-2">
            <div className="min-w-0 rounded-md border border-border bg-background p-3">
              <p className="text-xs font-normal uppercase tracking-wide text-muted-foreground">Creación</p>
              {data.resumen?.creacion ? <><p className="mt-1 break-words text-sm font-normal">{nombreActor(data.resumen.creacion)}</p><time className="text-xs text-muted-foreground">{new Date(data.resumen.creacion.createdAt).toLocaleString('es-CO')}</time></> : <p className="mt-1 text-sm text-muted-foreground">Sin evento de creación registrado.</p>}
            </div>
            <div className="min-w-0 rounded-md border border-border bg-background p-3">
              <p className="text-xs font-normal uppercase tracking-wide text-muted-foreground">Última acción</p>
              {data.resumen?.ultima ? <><p className="mt-1 break-words text-sm font-normal">{data.resumen.ultima.accion} · {nombreActor(data.resumen.ultima)}</p><time className="text-xs text-muted-foreground">{new Date(data.resumen.ultima.createdAt).toLocaleString('es-CO')}</time></> : <p className="mt-1 text-sm text-muted-foreground">Sin modificaciones registradas.</p>}
            </div>
          </section>
        ) : null}
        <div className="max-h-[60dvh] space-y-3 overflow-y-auto pr-1">
          {!loading && !data.registros.length ? <div className="rounded-md border border-dashed border-primary/30 p-8 text-center text-foreground/70">Este registro todavía no tiene eventos de auditoría.</div> : null}
          {data.registros.map((registro) => {
            const usuario = registro.usuarioCorreo || registro.usuarioId?.correo || registro.usuarioId?.email || registro.usuarioId?.nombre || registro.usuarioId?.nombreUsuario || registro.usuarioId?.nombre_cliente || 'Usuario autenticado';
            return <article key={registro._id} className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-foreground"><div className="mb-2 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"><div><span className="rounded bg-primary/15 px-2 py-1 text-xs font-semibold text-primary">{registro.accion}</span><p className="mt-2 text-sm font-medium">{usuario}</p></div><time className="text-xs text-foreground/70">{new Date(registro.createdAt).toLocaleString('es-CO')}</time></div><details><summary className="cursor-pointer text-sm font-semibold text-primary">Ver campos modificados</summary><div className="mt-2"><AuditoriaCambiosTable registro={registro} /></div></details></article>;
          })}
        </div>
        <DialogFooter className="flex-row items-center justify-between"><span className="text-xs text-foreground/70">{data.total} evento(s) · Página {data.pagina} de {data.totalPaginas}</span><div className="flex gap-2"><Button type="button" variant="outline" disabled={pagina <= 1 || loading} onClick={() => setPagina((p) => p - 1)}>Anterior</Button><Button type="button" variant="outline" disabled={pagina >= data.totalPaginas || loading} onClick={() => setPagina((p) => p + 1)}>Siguiente</Button></div></DialogFooter>
      </DialogContent>
    </Dialog>
  );

}
