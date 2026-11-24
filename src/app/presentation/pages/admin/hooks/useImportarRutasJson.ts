import { useEffect, useRef, useState } from 'react';
import { puedeImportarRutasJson, leerJsonRutas, importarRutasDesdeJson, type PlanImportacionRuta } from '@/app/services/admin/importarRutasJsonService';

export function useImportarRutasJson(onImported: () => void) {
  const [permitido, setPermitido] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState<PlanImportacionRuta[]>([]);
  const [aplicado, setAplicado] = useState(false);
  const json = useRef<unknown>(null);
  useEffect(() => {
    let active = true;
    void puedeImportarRutasJson().then((value) => { if (active) setPermitido(value); });
    return () => { active = false; };
  }, []);
  const seleccionar = async (file?: File) => {
    if (busy) return;
    json.current = null; setPlan([]); setError(''); setAplicado(false);
    if (!file) return;
    setBusy(true);
    try {
      const content = await leerJsonRutas(file);
      const result = await importarRutasDesdeJson(content, false);
      json.current = content; setPlan(result);
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  };
  const aplicar = async () => {
    if (busy || !json.current || !plan.length || aplicado) return;
    setBusy(true); setError('');
    try {
      setPlan(await importarRutasDesdeJson(json.current, true)); setAplicado(true);
      onImported();
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  };
  return { permitido, open, setOpen, busy, error, plan, aplicado, seleccionar, aplicar };
}
