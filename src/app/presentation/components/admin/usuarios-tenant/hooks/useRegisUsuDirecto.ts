import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import {
  crearRegisUsuDirecto,
  obtenerOpcionesRegisUsu,
  type PerfilSuperAdminOption,
  type RegisUsuRolOption as RolOption,
} from '@/app/services/tenantUsuariosService';
import { useGobernanzaRealtime } from '@/app/realtime/useGobernanzaRealtime';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { useCierreAltaVigente } from '@/app/hooks/acceso/useCierreAltaVigente';

/** Formulario en blanco del alta directa. */
const FORMULARIO_INICIAL = {
  correo: '', password: '', rol: '', perfilSuperAdmin: '',
  estado: true, verificado: false, canReferir: true,
};

interface OpcionesRegisUsuDirecto {
  open: boolean;
  onClose: () => void;
  /** Perfiles conocidos por la pantalla, usados si la consulta falla. */
  perfiles: PerfilSuperAdminOption[];
  onCreated?: () => void;
}

/**
 * Opciones, formulario y alta de un usuario RegisUsu. Los cambios de gobernanza refrescan los
 * selectores sin reiniciar lo elegido.
 * @param opciones Estado del diálogo, perfiles de respaldo y avisos.
 */
export function useRegisUsuDirecto({ open, onClose, perfiles, onCreated }: OpcionesRegisUsuDirecto) {
  const [form, setForm] = useState(FORMULARIO_INICIAL);
  const [saving, setSaving] = useState(false);
  const [options, setOptions] = useState<PerfilSuperAdminOption[]>(perfiles);
  const [roles, setRoles] = useState<RolOption[]>([]);
  const [loadingOptions, setLoadingOptions] = useState(false);
  const [perfilSelectOpen, setPerfilSelectOpen] = useState(false);
  const perfilSeleccionadoRef = useRef('');
  useEffect(() => { perfilSeleccionadoRef.current = form.perfilSuperAdmin; }); // refleja la última versión sin escribir el ref durante el render
  // La pantalla recalcula `perfiles` en cada render: se leen por ref para que eso no vuelva a pedir las opciones.
  const perfilesRef = useRef(perfiles);
  useEffect(() => { perfilesRef.current = perfiles; });

  /** Consulta las opciones con promesas; `loadingOptions` lo enciende `cargarOpciones` o, al abrir, el ajuste de abajo. */
  const consultarOpciones = useCallback(() => obtenerOpcionesRegisUsu()
    .then(({ perfilesSuperAdmin: opcionesNuevas, roles: rolesNuevos }) => {
      setOptions((anteriores) => {
        const seleccionado = perfilSeleccionadoRef.current;
        if (!seleccionado || opcionesNuevas.some((row) => row.id === seleccionado)) {
          return opcionesNuevas;
        }
        // El perfil elegido se conserva aunque la lista nueva ya no lo incluya.
        const opcionSostenida = anteriores.find((row) => row.id === seleccionado);
        return opcionSostenida ? [opcionSostenida, ...opcionesNuevas] : opcionesNuevas;
      });
      setRoles(rolesNuevos);
    })
    .catch(() => {
      setOptions(perfilesRef.current);
    })
    .finally(() => setLoadingOptions(false)), []);

  const cargarOpciones = useCallback(async () => {
    setLoadingOptions(true);
    await consultarOpciones();
  }, [consultarOpciones]);

  // Al cerrar se descarta el formulario; al abrir se enciende la carga (durante el render, no en el efecto).
  useAjustarAlCambiar([open, consultarOpciones], () => {
    if (!open) { setForm(FORMULARIO_INICIAL); setPerfilSelectOpen(false); }
    else setLoadingOptions(true);
  }, { incluirMontaje: true });

  useEffect(() => {
    if (open) void consultarOpciones();
  }, [open, consultarOpciones]);

  useGobernanzaRealtime(async (evento) => {
    if (!open) return;
    const scopes = new Set(evento?.scopes || []);
    if (!scopes.has('usuariosTenant') && !scopes.has('jerarquiaUsuarios') && !scopes.has('selects')) return;
    // Actualiza los arreglos sin desmontar el modal ni reiniciar los valores elegidos.
    await cargarOpciones();
  });

  const capturarCierre = useCierreAltaVigente({ open, onClose });
  const submit = async (event: FormEvent) => {
    // Si el diálogo se cierra y se reabre durante el alta, el resultado no cierra la apertura nueva.
    const cerrarAlConfirmar = capturarCierre();
    event.preventDefault();
    setSaving(true);
    try {
      const mensaje = await crearRegisUsuDirecto(form);
      toast.success(mensaje);
      onCreated?.();
      cerrarAlConfirmar();
    } catch (error) {
      toast.error(String((error as Error)?.message || 'No se pudo crear el usuario RegisUsu.'));
    } finally {
      setSaving(false);
    }
  };

  /** Hay al menos un perfil SuperAdmin que admite vinculación. */
  const hayPerfilDisponible = options.some((perfil) => perfil.disponible !== false);

  return {
    form,
    setForm,
    saving,
    options,
    roles,
    loadingOptions,
    perfilSelectOpen,
    setPerfilSelectOpen,
    hayPerfilDisponible,
    submit,
  };
}
