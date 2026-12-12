import { useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { guardarAlcanceGuardado, type AlcanceFormulario } from '@/app/services/alcanceFormularioService';

interface CapacidadAlcance { puedeParametrizar: boolean; loading: boolean; error: string; tenantId: string; marcarSucio: (valor: boolean) => void }
interface Opciones {
  formulario: string;
  capacidad: CapacidadAlcance;
  valores: AlcanceFormulario;
  tenantOriginal?: string;
  bloqueado?: boolean;
  guardarRegistro?: (alcance: AlcanceFormulario) => Promise<unknown>;
  onGuardado?: () => unknown;
}

/** Guardado independiente comun: nunca valida ni envia nombre, tipo, precio u otros campos de negocio. */
export function useGuardarAlcanceFormulario({ formulario, capacidad, valores, tenantOriginal, bloqueado, guardarRegistro, onGuardado }: Opciones) {
  const [guardandoAlcance, setGuardandoAlcance] = useState(false);
  const enCurso = useRef(false);
  const guardarAlcance = async () => {
    if (enCurso.current || bloqueado || !capacidad.puedeParametrizar || capacidad.loading || capacidad.error) return;
    enCurso.current = true; setGuardandoAlcance(true);
    try {
      const campos = { tenantPropietarioId: valores.tenantPropietarioId || tenantOriginal || capacidad.tenantId, tenantIds: valores.tenantIds || [] };
      if (guardarRegistro) await guardarRegistro(campos);
      // El resultado incluye existentes de la jerarquia, confirmados por el servidor.
      const resultado = guardarRegistro ? undefined : await guardarAlcanceGuardado(formulario, campos);
      capacidad.marcarSucio(false);
      await onGuardado?.();
      toast.success(guardarRegistro ? 'Alcance del registro guardado.' : `Alcance guardado para nuevos registros y ${resultado?.registrosEncontrados ?? 0} registros existentes de tu jerarquía.`);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'No se pudo guardar el alcance.'); }
    finally { enCurso.current = false; setGuardandoAlcance(false); }
  };
  return { guardarAlcance, guardandoAlcance };
}
