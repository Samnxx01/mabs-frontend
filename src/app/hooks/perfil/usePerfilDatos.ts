import { useEffect,useRef,useState } from 'react';
import { toast } from 'react-toastify';
import type { User,ClientProfile } from '@/types/common';
import { getProfileShippingAddress,saveProfileShippingAddress,type ProfileShippingAddress } from '@/app/services/clientService';
import { getSeguridadRutasMisVistasMarco,getPerfilSeguridadVisualizandoUsuario } from '@/app/services/perfil/perfilService';
import { mapPerfilClienteFromApi } from '@/app/utils/mapPerfilClienteFromApi';

const usuarioVacio: User = { _id: '', nombre: '', apellido: '', correo: '', rol: 'CLIENTE', estado: 'activo', role: 'CLIENTE', telefono: '', direccion: '' };

/** Perfil, vistas y direccion con respuestas ligadas a la cuenta/rama de la sesion; no renderiza UI. */
export function usePerfilDatos({ user, habilitado, syncClientProfile }: {
  user: User | null; habilitado: boolean; syncClientProfile: (profile: ClientProfile | null | undefined) => void;
}) {
  const contextoKey = JSON.stringify([user?._id, user?.auth?.tenantScope, habilitado]);
  const contexto = useRef({ key: contextoKey });
  if (contexto.current.key !== contextoKey) contexto.current = { key: contextoKey };
  const scope = contexto.current, activo = useRef(false), perfilScope = useRef<object | null>(null), direccionScope = useRef<object | null>(null);
  const lectura = useRef(0), direccionVersion = useRef(0), guardando = useRef(false), alertaScope = useRef<object | null>(null);
  const [localUser, setLocalUser] = useState<User>(user ?? usuarioVacio);
  const [clientProfile, setClientProfile] = useState<ClientProfile | null | undefined>(undefined);
  const [profileLoading, setProfileLoading] = useState(false);
  const [shippingAddress, setShippingAddress] = useState<ProfileShippingAddress | null>(null);
  const [addressLoading, setAddressLoading] = useState(false), [addressSaving, setAddressSaving] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false), [vistasMenuUsuario, setVistasMenuUsuario] = useState<string[]>([]);
  const vistasScope = useRef<object | null>(null);
  const direccionRef = useRef<HTMLInputElement>(null);
  const actual = () => activo.current && contexto.current === scope;
  useEffect(() => { activo.current = true; return () => { activo.current = false; ++lectura.current; ++direccionVersion.current; }; }, []);
  useEffect(() => { setLocalUser(user ?? usuarioVacio); }, [user]);
  const loadClientProfile = async () => {
    if (!actual() || !habilitado) return;
    const secuencia = ++lectura.current; setProfileLoading(true);
    try {
      const data = await getPerfilSeguridadVisualizandoUsuario();
      if (!actual() || secuencia !== lectura.current) return;
      perfilScope.current = scope;
      if (data?.ok && data.perfil) {
        const mapped = mapPerfilClienteFromApi(data.perfil); setClientProfile(mapped); syncClientProfile(mapped);
      } else setClientProfile(null);
    } catch {
      if (actual() && secuencia === lectura.current) { perfilScope.current = scope; setClientProfile(null); }
    } finally { if (actual() && secuencia === lectura.current) setProfileLoading(false); }
  };
  useEffect(() => {
    let vigente = true;
    setClientProfile(undefined); setShippingAddress(null); setVistasMenuUsuario([]); setIsEditingAddress(false); setAddressLoading(false);
    if (!habilitado) { setProfileLoading(false); return; }
    void loadClientProfile();
    void getSeguridadRutasMisVistasMarco().then((res: { data?: Array<{ path?: string }> } | null) => {
      if (!vigente || !actual()) return;
      vistasScope.current = scope;
      setVistasMenuUsuario((res?.data ?? []).map(v => String(v.path ?? '').trim().replace(/\/+$/, '').toLowerCase()).filter(Boolean));
    }).catch(() => { if (vigente && actual()) { vistasScope.current = scope; setVistasMenuUsuario([]); } });
    return () => { vigente = false; ++lectura.current; };
  }, [contextoKey]);

  useEffect(() => {
    let vigente = true;
    if (!habilitado || perfilScope.current !== scope || !clientProfile?._id) return;
    const version = ++direccionVersion.current; setAddressLoading(true);
    void getProfileShippingAddress().then(response => {
      if (!vigente || !actual() || version !== direccionVersion.current) return;
      direccionScope.current = scope; setShippingAddress(response.direccion);
      setLocalUser(prev => ({ ...prev, direccion: response.direccion?.nomenclatura || '' }));
      if (response.requiereDireccion && alertaScope.current !== scope) { alertaScope.current = scope; toast.warning(response.alerta || 'Debes parametrizar una dirección de envío.'); }
    }).catch(() => { if (vigente && actual() && version === direccionVersion.current) setShippingAddress(null); })
      .finally(() => { if (vigente && actual() && version === direccionVersion.current) setAddressLoading(false); });
    return () => { vigente = false; };
  }, [contextoKey, clientProfile?._id, clientProfile?.paisId, clientProfile?.departamentoId, clientProfile?.ciudadId]);

  // Recargas en vivo: silenciosas y aplazadas mientras se edita la dirección, porque repintar el campo
  // borraría lo escrito. Las pide `usePerfilDatosEnVivo`.
  const editando = useRef(false); editando.current = isEditingAddress;
  const pendiente = useRef({ perfil: false, direccion: false });
  /** Vuelve a leer el perfil de la sesión sin indicador de carga; conserva lo mostrado si falla. */
  const refrescarPerfil = async () => {
    // Sin perfil creado el formulario está en modo alta: repintarlo borraría lo que se esté digitando.
    if (!actual() || !habilitado || perfilScope.current !== scope || !clientProfile?._id) return;
    if (editando.current || guardando.current) { pendiente.current.perfil = true; return; }
    const secuencia = lectura.current;
    try {
      const data = await getPerfilSeguridadVisualizandoUsuario();
      if (!actual() || secuencia !== lectura.current || !data?.ok || !data.perfil) return;
      if (editando.current) { pendiente.current.perfil = true; return; }
      const mapped = mapPerfilClienteFromApi(data.perfil);
      if (JSON.stringify(mapped) === JSON.stringify(clientProfile)) return;
      setClientProfile(mapped); syncClientProfile(mapped);
    } catch { /* se conserva el perfil que ya se ve */ }
  };
  /** Vuelve a leer la dirección de envío sin indicador de carga ni avisos; conserva lo mostrado si falla. */
  const refrescarDireccion = async () => {
    if (!actual() || !habilitado || direccionScope.current !== scope) return;
    if (editando.current || guardando.current) { pendiente.current.direccion = true; return; }
    const version = direccionVersion.current;
    try {
      const response = await getProfileShippingAddress();
      if (!actual() || version !== direccionVersion.current || guardando.current) return;
      if (editando.current) { pendiente.current.direccion = true; return; }
      setShippingAddress(prev => JSON.stringify(prev) === JSON.stringify(response.direccion) ? prev : response.direccion);
      const direccion = response.direccion?.nomenclatura || '';
      setLocalUser(prev => prev.direccion === direccion ? prev : { ...prev, direccion });
    } catch { /* se conserva la dirección que ya se ve */ }
  };
  useEffect(() => {
    if (isEditingAddress) return;
    const { perfil, direccion } = pendiente.current;
    pendiente.current = { perfil: false, direccion: false };
    if (perfil) void refrescarPerfil();
    if (direccion) void refrescarDireccion();
  }, [isEditingAddress]);

  const handleEditAddress = () => {
    if (!actual() || perfilScope.current !== scope || !clientProfile?._id) { toast.warning('Primero debes crear la información personal del perfil.'); return; }
    setIsEditingAddress(true);
  };
  const handleSaveAddress = async () => {
    if (!actual() || !habilitado || guardando.current) return;
    const direccion = direccionRef.current?.value?.trim() || '';
    if (!direccion) { toast.warning('Ingresa la nomenclatura completa de la dirección.'); direccionRef.current?.focus(); return; }
    guardando.current = true; ++direccionVersion.current; setAddressLoading(false); setAddressSaving(true);
    try {
      const response = await saveProfileShippingAddress({ direccion }); if (!actual()) return;
      direccionScope.current = scope; setShippingAddress(response.direccion);
      setLocalUser(prev => ({ ...prev, direccion: response.direccion.nomenclatura }));
      alertaScope.current = scope; setIsEditingAddress(false);
      toast.success(response.msg || 'Dirección de envío actualizada y relacionada con terceros.');
    } catch (error) { if (actual()) toast.error(error instanceof Error ? error.message : 'No fue posible guardar la dirección de envío.'); }
    finally { guardando.current = false; if (activo.current) setAddressSaving(false); }
  };
  const onProfileUpdate = async (profile: ClientProfile) => {
    if (!actual()) return;
    perfilScope.current = scope; setClientProfile(profile); syncClientProfile(profile); await loadClientProfile();
  };
  return {
    contextoKey,
    localUser: String(localUser._id) === String(user?._id) ? localUser : user ?? usuarioVacio,
    clientProfile: perfilScope.current === scope ? clientProfile : undefined,
    profileLoading, shippingAddress: direccionScope.current === scope ? shippingAddress : null,
    addressLoading, addressSaving, isEditingAddress, direccionRef,
    vistasMenuUsuario: vistasScope.current === scope ? vistasMenuUsuario : [],
    handleEditAddress, handleSaveAddress, handleCancelAddress: () => setIsEditingAddress(false), onProfileUpdate,
    refrescarPerfil, refrescarDireccion,
  };
}
