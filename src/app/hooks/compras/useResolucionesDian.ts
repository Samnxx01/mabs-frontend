/**
 * Hook del diálogo «Consultar resoluciones DIAN»: ambiente elegido (Producción o QA), consulta a la DIAN con la
 * Configuración DIAN activa, selección y tipo por rango, e importación. La consulta es manual (cada clic llama a la DIAN).
 * Cancela la consulta en vuelo al cerrar o al consultar de nuevo y descarta respuestas obsoletas.
 * EN: Hook of the "Query DIAN resolutions" dialog.
 *
 * Services (services/compras/dianConfigService.ts): consultarResolucionesDian (al pulsar Consultar) e
 * importarResolucionesDian (al pulsar Importar; botón bloqueado mientras se guarda). Tras importar invalida la caché `dian:`.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  consultarResolucionesDian, importarResolucionesDian, type ConsultaResolucionesDian,
} from '@/app/services/compras/dianConfigService';
import { ErrorCompras, traducirErrorCompras } from '@/app/services/compras/erroresComprasService';
import { CLAVES_COMPRAS, comprasCacheStore } from '@/app/stores/comprasCacheStore';
import {
  alternarRango, alternarTodos, armarSeleccion, cambiarTipoRango, seleccionInicial, textoResultadoImportacion,
  type AmbienteDian, type RangoDian, type SeleccionRangos,
} from '@/app/utils/compras/seleccionResolucionesDian';

/**
 * El diálogo se monta solo mientras está abierto: cada apertura empieza limpia y al cerrarlo se cancela la consulta en vuelo.
 * @param ambienteConfiguracion Ambiente de la configuración activa: valor inicial del selector.
 */
export function useResolucionesDian(ambienteConfiguracion: AmbienteDian) {
  const [ambiente, setAmbiente] = useState<AmbienteDian>(ambienteConfiguracion);
  const [consulta, setConsulta] = useState<ConsultaResolucionesDian | null>(null);
  const [seleccion, setSeleccion] = useState<SeleccionRangos>({});
  const [consultando, setConsultando] = useState(false);
  const [importando, setImportando] = useState(false);
  const [error, setError] = useState<ErrorCompras | null>(null);
  const [exito, setExito] = useState('');
  const control = useRef<AbortController | null>(null);

  useEffect(() => () => { control.current?.abort(); }, []);

  /** Cambia el ambiente y descarta el resultado anterior (es de otro ambiente). */
  const elegirAmbiente = useCallback((valor: AmbienteDian) => {
    control.current?.abort(); control.current = null;
    setAmbiente(valor); setConsulta(null); setSeleccion({}); setError(null); setExito(''); setConsultando(false);
  }, []);

  /** Consulta la DIAN en el ambiente elegido. */
  const consultar = useCallback(async () => {
    control.current?.abort();
    const propio = new AbortController(); control.current = propio;
    setConsultando(true); setError(null); setExito('');
    try {
      const r = await consultarResolucionesDian(ambiente, propio.signal);
      if (control.current !== propio) return;
      setConsulta(r); setSeleccion(seleccionInicial(r.rangos));
    } catch (e) {
      if (control.current === propio && !propio.signal.aborted) setError(traducirErrorCompras(e));
    } finally {
      if (control.current === propio) setConsultando(false);
    }
  }, [ambiente]);

  const items = useMemo(() => (consulta ? armarSeleccion(seleccion, consulta.rangos) : []), [consulta, seleccion]);
  const importables = (consulta?.rangos ?? []).filter((r) => !r.yaRegistrada);
  const todosMarcados = importables.length > 0 && importables.every((r) => seleccion[r.id]?.marcado);

  /** Importa lo seleccionado y vuelve a consultar para reflejar lo registrado. Sin optimismo. */
  const importar = useCallback(async () => {
    if (!consulta || importando || !items.length) return;
    setImportando(true); setError(null); setExito('');
    try {
      const r = await importarResolucionesDian({ ambiente: consulta.ambiente, version: consulta.version, seleccion: items });
      setExito(textoResultadoImportacion({ importadas: r.importadas.length, omitidas: r.omitidas }));
      if (r.importadas.length) comprasCacheStore.invalidar(CLAVES_COMPRAS.dianTodo);
      await consultar();
    } catch (e) {
      setError(traducirErrorCompras(e));
    } finally { setImportando(false); }
  }, [consulta, importando, items, consultar]);

  return {
    ambiente, elegirAmbiente, consulta, consultando, importando, error, exito,
    seleccion, cantidadSeleccionada: items.length, todosMarcados,
    alternar: (r: RangoDian) => setSeleccion((s) => alternarRango(s, r)),
    cambiarTipo: (id: string, tipo: string) => setSeleccion((s) => cambiarTipoRango(s, id, tipo)),
    alternarTodos: () => setSeleccion((s) => (consulta ? alternarTodos(s, consulta.rangos) : s)),
    consultar, importar,
  };
}
