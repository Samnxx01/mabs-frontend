import { useEffect, useState } from 'react';
import { obtenerOpcionesAlcanceFormulario, obtenerAlcanceGuardado, type AlcanceFormulario, type TenantFormularioOpcion } from '@/app/services/alcanceFormularioService';
import { useParametrizacionRealtime } from '@/app/realtime/useParametrizacionRealtime';

/** Carga opciones al abrir y descarta respuestas de formularios cerrados; no asume permisos si falla. */
export function useAlcanceFormulario(abierto: boolean, formulario?: string) {
  const [opciones, setOpciones] = useState<TenantFormularioOpcion[]>([]);
  const [tenantId, setTenantId] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [puedeParametrizar, setPuedeParametrizar] = useState(false);
  const [revision, setRevision] = useState(0);
  const [dirty, marcarSucio] = useState(false);
  const [preferencia, setPreferencia] = useState<AlcanceFormulario | null>(null);
  // Al abrir/cerrar, refrescar o cambiar de formulario se reinicia el estado durante el render (también al montar abierto).
  const [claveCarga, setClaveCarga] = useState<{ abierto: boolean; revision: number; formulario?: string } | null>(null);
  if (!claveCarga || claveCarga.abierto !== abierto || claveCarga.revision !== revision || claveCarga.formulario !== formulario) {
    setClaveCarga({ abierto, revision, formulario });
    if (!abierto) marcarSucio(false);
    else { setLoading(true); setError(''); setOpciones([]); setTenantId(''); setPuedeParametrizar(false); }
  }
  useEffect(() => {
    if (!abierto) return;
    let vigente = true;
    obtenerOpcionesAlcanceFormulario().then(async data => {
      // Acredita la capacidad antes de leer preferencias: si esa lectura falla, muestra el error sin ocultar el selector.
      if (vigente) { setOpciones(data.tenants); setTenantId(data.tenantId); setPuedeParametrizar(data.puedeParametrizar === true); }
      const guardado = data.puedeParametrizar && formulario ? await obtenerAlcanceGuardado(formulario) : null;
      if (vigente) {
        setOpciones(data.tenants); setTenantId(guardado?.tenantId || data.tenantId); setPuedeParametrizar(data.puedeParametrizar === true);
        setPreferencia(guardado ? { tenantPropietarioId: guardado.tenantId, tenantIds: guardado.tenantIds } : null);
      }
    }).catch(e => {
      if (vigente) setError(e instanceof Error ? e.message : 'No se pudo cargar el alcance.');
    }).finally(() => { if (vigente) setLoading(false); });
    return () => { vigente = false; };
  }, [abierto, revision, formulario]);
  useParametrizacionRealtime(['alcance-formularios', 'reglas-ventas'], () => setRevision(v => v + 1), abierto, dirty);
  return { opciones, tenantId, error, loading, puedeParametrizar, dirty, marcarSucio, preferencia };
}
