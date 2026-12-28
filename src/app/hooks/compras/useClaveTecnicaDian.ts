/**
 * Hook del diálogo «Consultar clave técnica DIAN»: consulta en producción los prefijos DIST y DS y guarda la clave de una
 * resolución. La consulta es manual; guardar bloquea el botón hasta la respuesta (sin optimismo) y luego vuelve a consultar.
 * El diálogo se monta solo mientras está abierto: al cerrarlo se cancela la consulta en vuelo.
 * EN: Hook of the "Query DIAN technical key" dialog.
 *
 * Services (services/compras/dianConfigService.ts): consultarClaveTecnicaDian y guardarClaveTecnicaDian. Tras guardar invalida `dian:`.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  consultarClaveTecnicaDian, guardarClaveTecnicaDian, type ClaveTecnicaRango, type ConsultaClaveTecnica,
} from '@/app/services/compras/dianConfigService';
import { ErrorCompras, traducirErrorCompras } from '@/app/services/compras/erroresComprasService';
import { CLAVES_COMPRAS, comprasCacheStore } from '@/app/stores/comprasCacheStore';

export function useClaveTecnicaDian() {
  const [consulta, setConsulta] = useState<ConsultaClaveTecnica | null>(null);
  const [consultando, setConsultando] = useState(false);
  const [guardando, setGuardando] = useState<string | null>(null);
  const [error, setError] = useState<ErrorCompras | null>(null);
  const [exito, setExito] = useState('');
  const control = useRef<AbortController | null>(null);
  useEffect(() => () => { control.current?.abort(); }, []);

  /** Consulta la DIAN (producción). */
  const consultar = useCallback(async () => {
    control.current?.abort();
    const propio = new AbortController(); control.current = propio;
    setConsultando(true); setError(null);
    try {
      const r = await consultarClaveTecnicaDian(propio.signal);
      if (control.current === propio) setConsulta(r);
    } catch (e) {
      if (control.current === propio && !propio.signal.aborted) setError(traducirErrorCompras(e));
    } finally {
      if (control.current === propio) setConsultando(false);
    }
  }, []);

  /** Guarda la clave técnica de una resolución y vuelve a consultar para mostrar el estado nuevo. */
  const guardar = useCallback(async (rango: ClaveTecnicaRango) => {
    if (!consulta || guardando) return;
    setGuardando(rango.clave); setError(null); setExito('');
    try {
      const r = await guardarClaveTecnicaDian({ prefijo: rango.prefijo, numeroResolucion: rango.numeroResolucion, version: consulta.version });
      setExito(r.actualizada
        ? `Clave técnica guardada para ${rango.prefijo} ${rango.numeroResolucion} (${r.tiposDocumento.join(', ')}).`
        : `La clave técnica de ${rango.prefijo} ${rango.numeroResolucion} ya estaba guardada.`);
      if (r.actualizada) comprasCacheStore.invalidar(CLAVES_COMPRAS.dianTodo);
      await consultar();
    } catch (e) {
      setError(traducirErrorCompras(e));
    } finally { setGuardando(null); }
  }, [consulta, guardando, consultar]);

  return { consulta, consultando, guardando, error, exito, consultar, guardar };
}
