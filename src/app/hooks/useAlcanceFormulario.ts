import { useEffect, useState } from 'react';
import { obtenerOpcionesAlcanceFormulario, type TenantFormularioOpcion } from '@/app/services/alcanceFormularioService';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';

/** Carga opciones al abrir y descarta respuestas de formularios cerrados; no asume permisos si falla. */
export function useAlcanceFormulario(abierto: boolean) {
  const [opciones, setOpciones] = useState<TenantFormularioOpcion[]>([]);
  const [tenantId, setTenantId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [puedeParametrizar, setPuedeParametrizar] = useState(false);
  const [revision, setRevision] = useState(0);
  const [dirty, marcarSucio] = useState(false);
  useEffect(() => {
    if (!abierto) { marcarSucio(false); return; }
    let vigente = true;
    setLoading(true); setError(''); setOpciones([]); setTenantId(''); setPuedeParametrizar(false);
    obtenerOpcionesAlcanceFormulario().then(data => {
      if (vigente) { setOpciones(data.tenants); setTenantId(data.tenantId); setPuedeParametrizar(data.puedeParametrizar === true); }
    }).catch(e => {
      if (vigente) setError(e instanceof Error ? e.message : 'No se pudo cargar el alcance.');
    }).finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [abierto, revision]);
  useParametrizacionRealtime(['alcance-formularios', 'reglas-ventas'], () => setRevision(v => v + 1), abierto, dirty);
  return { opciones, tenantId, error, loading, puedeParametrizar, marcarSucio };
}
