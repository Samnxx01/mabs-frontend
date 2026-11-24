import { useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import AuditoriaCrudModal from '@/app/presentation/components/auditoria/AuditoriaCrudModal';

export default function AuditoriaRuta() {
  const [search] = useSearchParams();
  const [open, setOpen] = useState(true);
  const id = search.get('rutaId') || '';
  return <main className="p-6">
    <h1 className="text-2xl">Auditoría de ruta</h1>
    {id ? <><Button onClick={() => setOpen(true)}>Consultar historial</Button>
      <AuditoriaCrudModal open={open} onOpenChange={setOpen} entidad="RUTA_SEGURIDAD" entidadId={id} />
    </> : <p>Selecciona una ruta desde Gestión de Rutas.</p>}
  </main>;
}
