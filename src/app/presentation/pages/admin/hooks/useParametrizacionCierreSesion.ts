import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { getApi, putApi } from '@/app/services/admin/parametrizacionCierreSesionDialogService';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';

type Rol = { id: string; rol: string; label: string };
type Alcance = { tipo: 'TENANT_SUPER_ADMIN' | 'TENANT_GLOBAL' | 'TENANT_CORPORATIVO'; tenantId: string; label: string };
type Politica = { codigo: string; tipo: Alcance['tipo']; tenantId: string; roles: string[]; activo: boolean };
type Data = { referencia: string; alcance: 'GLOBAL' | 'TENANT_ACTUAL'; roles: Rol[]; alcances: Alcance[]; politicas: Politica[] };

/** Identificador de un alcance dentro del selector. */
export const claveAlcance = (scope: Pick<Alcance, 'tipo' | 'tenantId'>): string => scope.tipo + ':' + scope.tenantId;

/** Consulta la parametrización de cierre de sesiones; lanza si la respuesta no la trae. */
const consultarParametrizacion = async (): Promise<Data> => {
  const response = await getApi();
  const next = response?.parametrizacion as Data | undefined;
  if (!next) throw new Error(response?.msg || 'Respuesta de parametrizacion invalida.');
  return next;
};

/**
 * Estado, efectos y acciones del diálogo de política de cierre de sesiones.
 * @param open Si el diálogo está abierto; al cerrarlo se descarta todo.
 * @returns Parametrización, selección editable y acciones de cambio y guardado.
 */
export function useParametrizacionCierreSesion(open: boolean) {
  const [data, setData] = useState<Data | null>(null);
  const [selectedScope, setSelectedScope] = useState('');
  const [selectedRoles, setSelectedRoles] = useState<string[]>([]);
  const [activo, setActivo] = useState(true);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  // Cambios sin guardar y alcance al que pertenecen: la recarga en vivo no los pisa.
  const editadoRef = useRef(false);
  const alcanceCargadoRef = useRef('');

  const aplicar = (next: Data, preferred: string): void => {
    setData(next);
    const keys = next.alcances.map(claveAlcance);
    setSelectedScope(keys.includes(preferred) ? preferred : (keys[0] || ''));
  };

  /** Consulta la parametrización; quien la invoque decide si marca `loading` antes. */
  const leer = (preferred = ''): Promise<void> => consultarParametrizacion()
    .then((next) => aplicar(next, preferred))
    .catch((error: unknown) => {
      setData(null);
      toast.error((error as Error)?.message || 'No fue posible cargar la parametrizacion de sesiones.');
    })
    .finally(() => { setLoading(false); });

  const cargar = (preferred = ''): Promise<void> => {
    setLoading(true);
    return leer(preferred);
  };

  // Al abrir marca la carga; al cerrar descarta lo leído (durante el render, sin cascada desde el efecto).
  useAjustarAlCambiar([open], () => {
    if (open) setLoading(true);
    else { setData(null); setSelectedScope(''); setSelectedRoles([]); setActivo(true); }
  }, { incluirMontaje: true });
  useEffect(() => {
    if (open) void leer();
    else {
      editadoRef.current = false;
      alcanceCargadoRef.current = '';
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- solo debe reaccionar a abrir/cerrar el modal; `leer` se recrea en cada render
  }, [open]);

  const alcance = useMemo(() => data?.alcances.find((row) => claveAlcance(row) === selectedScope) || null, [data, selectedScope]);
  useEffect(() => {
    if (!data || !alcance) return;
    if (editadoRef.current && alcanceCargadoRef.current === selectedScope) return;
    editadoRef.current = false;
    alcanceCargadoRef.current = selectedScope;
    const politica = data.politicas.find((row) => claveAlcance(row) === selectedScope);
    setSelectedRoles(politica?.roles || []);
    setActivo(politica?.activo !== false);
  }, [data, alcance, selectedScope]);

  // La política cambió en otra sesión: se actualiza sin indicador de carga y respetando la selección editada.
  useEventoRealtime('politicaCierreSesiones', () => {
    if (!open) return;
    consultarParametrizacion()
      .then((next) => aplicar(next, alcanceCargadoRef.current))
      .catch(() => { /* se conserva lo visible */ });
  });

  /** Reemplaza los roles marcados por decisión del usuario. */
  const seleccionarRoles = (roles: string[]): void => {
    editadoRef.current = true;
    setSelectedRoles(roles);
  };

  const toggleRol = (rol: string, checked: boolean): void => {
    editadoRef.current = true;
    setSelectedRoles((current) => checked
      ? [...new Set([...current, rol])]
      : current.filter((item) => item !== rol));
  };

  const cambiarActivo = (valor: boolean): void => {
    editadoRef.current = true;
    setActivo(valor);
  };

  const guardar = async (): Promise<void> => {
    if (!alcance) return;
    setSaving(true);
    try {
      const response = await putApi(alcance, selectedRoles, activo);
      if (response?.ok === false) throw new Error(response?.msg || 'No fue posible guardar la politica.');
      toast.success(response?.msg || 'Parametrizacion guardada.');
      editadoRef.current = false;
      await cargar(selectedScope);
    } catch (error: unknown) {
      toast.error((error as Error)?.message || 'No fue posible guardar la parametrizacion.');
    } finally { setSaving(false); }
  };

  return {
    data, alcance, selectedScope, setSelectedScope, selectedRoles, seleccionarRoles, toggleRol,
    activo, cambiarActivo, loading, saving, guardar,
  };
}
