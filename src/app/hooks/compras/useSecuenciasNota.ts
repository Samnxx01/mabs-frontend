/**
 * Hook del modal «Secuencias» de notas crédito/débito: carga al abrir, mantiene el formulario de cada naturaleza y guarda.
 * Sin markup. Reglas y vista previa en `utils/compras/secuenciaNota`; HTTP en `services/compras/secuenciaNotaService`.
 * El modal se monta solo al abrirse (NotasCompra), por eso el estado inicial ya es «cargando».
 * Limpieza: la carga se cancela al cerrar o desmontar.
 * EN: Hook for the purchase-note numbering dialog.
 */
import { useCallback, useEffect, useState } from 'react';
import { guardarSecuenciaNota, listarSecuenciasNota } from '@/app/services/compras/secuenciaNotaService';
import {
  cuerpoSecuencia, formularioDesde, validarSecuencia, vistaPreviaSecuencia,
  type FormularioSecuencia, type NaturalezaNota, type SecuenciaNota,
} from '@/app/utils/compras/secuenciaNota';

const VACIO: FormularioSecuencia = { prefijo: '', longitud: '6', continuarDesde: '' };
const otra = (n: NaturalezaNota): NaturalezaNota => (n === 'CREDITO' ? 'DEBITO' : 'CREDITO');

export function useSecuenciasNota(abierto: boolean) {
  const [secuencias, setSecuencias] = useState<Record<NaturalezaNota, SecuenciaNota | null>>({ CREDITO: null, DEBITO: null });
  const [formularios, setFormularios] = useState<Record<NaturalezaNota, FormularioSecuencia>>({ CREDITO: VACIO, DEBITO: VACIO });
  const [cargando, setCargando] = useState(abierto);
  const [guardando, setGuardando] = useState<NaturalezaNota | null>(null);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');

  const aplicar = useCallback((s: SecuenciaNota) => {
    setSecuencias((prev) => ({ ...prev, [s.naturaleza]: s }));
    setFormularios((prev) => ({ ...prev, [s.naturaleza]: formularioDesde(s) }));
  }, []);

  useEffect(() => {
    if (!abierto) return undefined;
    const ctrl = new AbortController();
    listarSecuenciasNota(ctrl.signal)
      .then((lista) => lista.forEach(aplicar))
      .catch((e: { cancelado?: boolean; message?: string }) => { if (!e?.cancelado) setError(e?.message || 'No se pudieron cargar las secuencias.'); })
      .finally(() => { if (!ctrl.signal.aborted) setCargando(false); });
    return () => ctrl.abort();
  }, [abierto, aplicar]);

  const cambiar = useCallback((n: NaturalezaNota, campo: keyof FormularioSecuencia, valor: string) => {
    setFormularios((prev) => ({ ...prev, [n]: { ...prev[n], [campo]: valor } }));
    setMensaje('');
  }, []);

  const errores = (n: NaturalezaNota): string[] => validarSecuencia(formularios[n], secuencias[n]?.ultimoUsado ?? 0, formularios[otra(n)].prefijo);
  const vistaPrevia = (n: NaturalezaNota): string | null => vistaPreviaSecuencia(formularios[n], secuencias[n]?.ultimoUsado ?? 0);

  const guardar = useCallback(async (n: NaturalezaNota) => {
    if (validarSecuencia(formularios[n], secuencias[n]?.ultimoUsado ?? 0, formularios[otra(n)].prefijo).length) return;
    setGuardando(n); setError(''); setMensaje('');
    try {
      const guardada = await guardarSecuenciaNota(n, cuerpoSecuencia(formularios[n]));
      aplicar(guardada);
      setMensaje(`Secuencia de notas ${n === 'CREDITO' ? 'crédito' : 'débito'} guardada. Próximo número: ${guardada.ejemplo}.`);
    } catch (e) {
      setError((e as { message?: string })?.message || 'No se pudo guardar la secuencia.');
    } finally {
      setGuardando(null);
    }
  }, [formularios, secuencias, aplicar]);

  return { secuencias, formularios, cargando, guardando, error, mensaje, cambiar, errores, vistaPrevia, guardar };
}
