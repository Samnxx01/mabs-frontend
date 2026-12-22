import { descargarDiagnosticoAccesos } from '@/app/services/admin/diagnosticoAccesosService';
import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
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
  // Conteo por estado y bloqueo: con algún CONFLICTO no se puede confirmar (el backend tampoco lo permite).
  const resumen = useMemo(() => ({
    crear: plan.filter((item) => item.estado === 'CREAR').length,
    existen: plan.filter((item) => item.estado === 'EXISTE').length,
    duplicadas: plan.filter((item) => item.estado === 'DUPLICADA').length,
    conflictos: plan.filter((item) => item.estado === 'CONFLICTO').length,
  }), [plan]);
  const puedeAplicar = !busy && !aplicado && plan.length > 0 && resumen.conflictos === 0 && resumen.crear > 0;
  const seleccionar = async (file?: File) => {
    if (busy) return;
    json.current = null; setPlan([]); setError(''); setAplicado(false);
    if (!file) return;
    setBusy(true);
    try {
      const content = await leerJsonRutas(file);
      const result = await importarRutasDesdeJson(content, false);
      json.current = content; setPlan(result);
    } catch (err) { setError((err as Error).message); toast.error((err as Error).message); }
    finally { setBusy(false); }
  };
  const aplicar = async () => {
    if (!puedeAplicar || !json.current) return;
    setBusy(true); setError('');
    try {
      const resultado = await importarRutasDesdeJson(json.current, true);
      setPlan(resultado); setAplicado(true);
      const creadas = resultado.filter((item) => item.estado === 'CREAR').length;
      const omitidas = resultado.filter((item) => item.estado === 'EXISTE' || item.estado === 'DUPLICADA').length;
      toast.success(`Importación completada: ${creadas} ruta(s) nueva(s) creada(s)${omitidas ? `, ${omitidas} omitida(s) por ya existir` : ''}.`);
      onImported();
    } catch (err) { setError((err as Error).message); toast.error((err as Error).message); }
    finally { setBusy(false); }
  };
  const exportar = async () => {
    if (busy || !permitido) return;
    setBusy(true);
    try {
      await descargarDiagnosticoAccesos();
    } catch {
      toast.error('No se pudo descargar el diagnóstico. Verifica tu sesión y los permisos de exportación.');
    } finally {
      setBusy(false);
    }
  };
  return { permitido, exportar, open, setOpen, busy, error, plan, aplicado, resumen, puedeAplicar, seleccionar, aplicar };
}
