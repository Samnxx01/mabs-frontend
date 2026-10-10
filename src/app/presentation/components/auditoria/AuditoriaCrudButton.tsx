import { useState } from 'react';
import { History } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AuditoriaCrudModal from './AuditoriaCrudModal';

export default function AuditoriaCrudButton({ entidad, entidadId, titulo, compact = true, recursoEnVivo }: { entidad: string; entidadId?: string; titulo?: string; compact?: boolean; recursoEnVivo?: string }): React.ReactElement {
  const [open, setOpen] = useState(false);
  return <><Button type="button" variant="ghost" size={compact ? 'icon' : 'default'} className={compact ? 'h-8 w-8 text-primary' : 'text-foreground'} title="Ver auditoría" disabled={!entidadId} onClick={() => setOpen(true)}><History className="h-4 w-4" />{compact ? null : <span className="ml-2">Auditoría</span>}</Button><AuditoriaCrudModal open={open} onOpenChange={setOpen} entidad={entidad} entidadId={entidadId} titulo={titulo} recursoEnVivo={recursoEnVivo} /></>;
}
