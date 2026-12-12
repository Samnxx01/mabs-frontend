import { useCallback, useEffect, useState } from 'react';
import { activarUrlDesdeEntorno, consultarSincronizacionUrls, sincronizarUrls } from '@/app/modules/claves-sistema/api/clavesSistema.api';
import { useSincronizacion } from '@/app/modules/claves-sistema/hooks/useSincronizacion';
import {
  actualizarDominio,
  crearDominio,
  eliminarDominio,
  listarDominios,
  sincronizarDominio,
} from '@/app/services/dominiosService';
import { resolveEntityPublicId } from '@/app/utils/entityPublicId';
import { useDominiosRealtime } from '@/app/realtime/useDominiosRealtime';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { PREFIJO_PARAMETRO, type Dominio, type FormularioDominioDatos } from '../types/parametrizacion.types';

/** Qué se está escribiendo: un registro nuevo (`id` null) o la edición de uno existente. */
export interface EdicionDominio extends FormularioDominioDatos {
  id: string | null;
  /** Valor guardado, para no reenviarlo si no cambió. */
  original: string;
  /** El valor actual no se puede ver: el campo empieza vacío y vacío lo conserva. */
  oculto?: boolean;
}

const VACIO: EdicionDominio = { id: null, original: '', etiquetas: '', proovedor: '', dominio: '', bypassDominios: [] };

const mensajeDe = (error: unknown): string => (error instanceof Error ? error.message : 'No se pudo completar la operación.');

/**
 * CRUD de apisdominios (dominios y URLs parametrizadas) para el panel central. Las acciones lanzan el error del backend
 * para que la pantalla lo avise.
 */
export function useDominiosParametros() {
  const [dominios, setDominios] = useState<Dominio[]>([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [edicion, setEdicion] = useState<EdicionDominio | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const sincronizacion = useSincronizacion(consultarSincronizacionUrls, sincronizarUrls);
  const { recargar: recargarSincronizacion } = sincronizacion;

  /**
   * Consulta los dominios con promesas (los setState quedan dentro de callbacks) y apaga `cargando`.
   * Los indicadores se encienden en `recargar` o, al montar, en el ajuste de abajo.
   */
  const consultarDominios = useCallback(() => {
    void recargarSincronizacion(); // async: no lanza de forma síncrona
    return listarDominios(true)
      .then((lista) => setDominios(lista as Dominio[]))
      .catch((e: unknown) => setError(mensajeDe(e)))
      .finally(() => setCargando(false));
  }, [recargarSincronizacion]);

  const recargar = useCallback(async () => {
    setCargando(true);
    setError(null);
    await consultarDominios();
  }, [consultarDominios]);

  // Al montar (o si cambia la consulta) los indicadores se encienden durante el render, como antes lo hacía `recargar`.
  useAjustarAlCambiar([consultarDominios], () => {
    setCargando(true);
    setError(null);
  }, { incluirMontaje: true });

  useEffect(() => { void consultarDominios(); }, [consultarDominios]);
  // Cambios en apisdominios (otra sesión o Compass): el backend avisa por socket y se vuelve a consultar.
  useDominiosRealtime(recargar, ['dominios']);

  // Ejecuta una escritura y recarga; el error sube a la pantalla.
  const escribir = useCallback(async (accion: () => Promise<void>) => {
    setOcupado(true);
    try {
      await accion();
      await recargar();
    } finally {
      setOcupado(false);
    }
  }, [recargar]);

  const nuevo = useCallback((etiquetas = '') => {
    const proovedor = etiquetas.startsWith(PREFIJO_PARAMETRO) ? 'MABS' : '';
    setEdicion({ ...VACIO, etiquetas, proovedor });
  }, []);

  const editar = useCallback((fila: Dominio) => {
    const oculto = fila.valorOculto === true;
    const valor = oculto ? '' : String(fila.dominio ?? '');
    setEdicion({
      id: resolveEntityPublicId(fila) || null,
      original: valor,
      oculto,
      etiquetas: String(fila.etiquetas ?? ''),
      proovedor: String(fila.proovedor ?? ''),
      dominio: valor,
      bypassDominios: [...(fila.bypassDominios ?? [])],
    });
  }, []);

  const cambiar = useCallback((cambios: Partial<FormularioDominioDatos>) => {
    setEdicion((actual) => (actual ? { ...actual, ...cambios } : actual));
  }, []);

  const cancelar = useCallback(() => setEdicion(null), []);

  /** Crea o actualiza según la edición abierta. */
  const guardar = useCallback(async () => {
    if (!edicion) return;
    const etiquetas = edicion.etiquetas.trim();
    const proovedor = edicion.proovedor.trim();
    const dominio = edicion.dominio.trim();
    const conservaValor = Boolean(edicion.id && edicion.oculto && !dominio);
    if (!etiquetas || !proovedor || (!dominio && !conservaValor)) throw new Error('Etiqueta, proveedor y valor son obligatorios.');
    await escribir(async () => {
      if (!edicion.id) {
        await crearDominio({ etiquetas, proovedor, dominio });
      } else {
        await actualizarDominio(edicion.id, {
          etiquetas,
          proovedor,
          bypassDominios: edicion.bypassDominios,
          ...(!dominio || dominio === edicion.original ? {} : { dominio }),
        });
      }
      setEdicion(null);
    });
  }, [edicion, escribir]);

  const cambiarEstado = useCallback((fila: Dominio, estado: boolean) => escribir(() =>
    actualizarDominio(resolveEntityPublicId(fila), {
      etiquetas: String(fila.etiquetas ?? ''),
      proovedor: String(fila.proovedor ?? ''),
      bypassDominios: fila.bypassDominios ?? [],
      estadoDominio: estado,
    })), [escribir]);

  const activarDesdeEntorno = useCallback((nombre: string) => escribir(() => activarUrlDesdeEntorno(nombre)), [escribir]);

  const eliminar = useCallback((fila: Dominio) => escribir(() => eliminarDominio(resolveEntityPublicId(fila))), [escribir]);

  const sincronizarProduccion = useCallback(
    (fila: Dominio) => escribir(() => sincronizarDominio(resolveEntityPublicId(fila))),
    [escribir],
  );

  return {
    dominios, cargando, error, edicion, ocupado, sincronizacion,
    recargar, nuevo, editar, cambiar, cancelar, guardar, cambiarEstado, activarDesdeEntorno, eliminar, sincronizarProduccion,
  };
}
