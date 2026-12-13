import { useEffect,useRef,useState } from 'react';
import { toast } from 'react-toastify';
import type { User,ClientProfile } from '@/types/common';
import { getProfileShippingAddress,saveProfileShippingAddress,type ProfileShippingAddress } from '@/app/services/clientService';
import { getSeguridadRutasMisVistasMarco,getPerfilSeguridadVisualizandoUsuario } from '@/app/services/perfil/perfilService';
import { mapPerfilClienteFromApi } from '@/app/utils/mapPerfilClienteFromApi';

/** Campos del ámbito cuya propiedad se marca al recibir datos. */
type MarcaAlcance = 'perfil' | 'direccion' | 'vistas';

const usuarioVacio: User = { _id: '', nombre: '', apellido: '', correo: '', rol: 'CLIENTE', estado: 'activo', role: 'CLIENTE', telefono: '', direccion: '' };

/** Perfil, vistas y direccion con respuestas ligadas a la cuenta/rama de la sesion; no renderiza UI. */
export function usePerfilDatos({ user, habilitado, syncClientProfile }: {
  user: User | null; habilitado: boolean; syncClientProfile: (profile: ClientProfile | null | undefined) => void;
}) {
  const contextoKey = JSON.stringify([user?._id, user?.auth?.tenantScope, habilitado]);
  // El ámbito es un objeto nuevo por contexto de sesión; se renueva durante el render al comparar con la clave previa (sin escribir refs).
  const [ambito, setAmbito] = useState({ key: contextoKey });
  let scope = ambito;
  const cambioAmbito = ambito.key !== contextoKey;
  if (cambioAmbito) { scope = { key: contextoKey }; setAmbito(scope); }
  const contexto = useRef(scope), activo = useRef(false);
  // Marcas de propiedad por ámbito: el ref sirve a las funciones asíncronas y el estado espeja la marca para el render.
  const marcas = useRef<Partial<Record<MarcaAlcance, object>>>({});
  const [marcasVisibles, setMarcasVisibles] = useState<Partial<Record<MarcaAlcance, object>>>({});
  const marcar = (campo: MarcaAlcance) => {
    marcas.current[campo] = scope;
    setMarcasVisibles(previo => previo[campo] === scope ? previo : { ...previo, [campo]: scope });
  };
  const lectura = useRef(0), direccionVersion = useRef(0), guardando = useRef(false), alertaScope = useRef<object | null>(null);
  const [localUser, setLocalUser] = useState<User>(user ?? usuarioVacio);
  const [clientProfile, setClientProfile] = useState<ClientProfile | null | undefined>(undefined);
  // Nace según `habilitado` porque la lectura del perfil arranca al montar.
  const [profileLoading, setProfileLoading] = useState(habilitado);
  const [shippingAddress, setShippingAddress] = useState<ProfileShippingAddress | null>(null);
  const [addressLoading, setAddressLoading] = useState(false), [addressSaving, setAddressSaving] = useState(false);
  const [isEditingAddress, setIsEditingAddress] = useState(false), [vistasMenuUsuario, setVistasMenuUsuario] = useState<string[]>([]);
  const direccionRef = useRef<HTMLInputElement>(null);
  // Al cambiar el contexto de sesión (el ámbito se acaba de renovar arriba) se descartan los datos del anterior durante el render.
  if (scope !== ambito) {
    setClientProfile(undefined); setShippingAddress(null); setVistasMenuUsuario([]); setIsEditingAddress(false); setAddressLoading(false);
    setProfileLoading(habilitado);
  }
  const actual = () => activo.current && contexto.current === scope;
  // El contador del ref se invalida al limpiar el efecto; no es un nodo del DOM.
  // El ámbito vigente se sincroniza antes que el resto de efectos (se declara primero).
  useEffect(() => { contexto.current = scope; });
  useEffect(() => { activo.current = true; const lecturaCierre = lectura; const direccionVersionCierre = direccionVersion; return () => { activo.current = false; ++lecturaCierre.current; ++direccionVersionCierre.current; }; }, []);
  // Al cambiar el usuario recibido se reinicia la copia local durante el render (comparación con el valor previo).
  const [userPrevio, setUserPrevio] = useState(user);
  if (userPrevio !== user) { setUserPrevio(user); setLocalUser(user ?? usuarioVacio); }
  /** Pide el perfil sin marcar la carga. */
  const leerClientProfile = (): Promise<void> => {
    if (!actual() || !habilitado) return Promise.resolve();
    const secuencia = ++lectura.current;
    return getPerfilSeguridadVisualizandoUsuario()
      .then((data) => {
        if (!actual() || secuencia !== lectura.current) return;
        marcar('perfil');
        if (data?.ok && data.perfil) {
          const mapped = mapPerfilClienteFromApi(data.perfil); setClientProfile(mapped); syncClientProfile(mapped);
        } else setClientProfile(null);
      })
      .catch(() => {
        if (actual() && secuencia === lectura.current) { marcar('perfil'); setClientProfile(null); }
      })
      .finally(() => { if (actual() && secuencia === lectura.current) setProfileLoading(false); });
  };
  const loadClientProfile = async () => {
    if (!actual() || !habilitado) return;
    setProfileLoading(true);
    await leerClientProfile();
  };
  useEffect(() => {
    let vigente = true;
    if (!habilitado) return;
    void leerClientProfile();
    void getSeguridadRutasMisVistasMarco().then((res: { data?: Array<{ path?: string }> } | null) => {
      if (!vigente || !actual()) return;
      marcar('vistas');
      setVistasMenuUsuario((res?.data ?? []).map(v => String(v.path ?? '').trim().replace(/\/+$/, '').toLowerCase()).filter(Boolean));
    }).catch(() => { if (vigente && actual()) { marcar('vistas'); setVistasMenuUsuario([]); } });
    // El contador del ref se invalida al limpiar el efecto; no es un nodo del DOM.
    const lecturaCierre = lectura; return () => { vigente = false; ++lecturaCierre.current; };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Se recarga solo al cambiar el contexto de sesión; scope/actual/leerClientProfile se recrean en cada render.
  }, [contextoKey]);

  useEffect(() => {
    let vigente = true;
    if (!habilitado || marcas.current.perfil !== scope || !clientProfile?._id) return;
    const version = ++direccionVersion.current; setAddressLoading(true);
    void getProfileShippingAddress().then(response => {
      if (!vigente || !actual() || version !== direccionVersion.current) return;
      marcar('direccion'); setShippingAddress(response.direccion);
      setLocalUser(prev => ({ ...prev, direccion: response.direccion?.nomenclatura || '' }));
      if (response.requiereDireccion && alertaScope.current !== scope) { alertaScope.current = scope; toast.warning(response.alerta || 'Debes parametrizar una dirección de envío.'); }
    }).catch(() => { if (vigente && actual() && version === direccionVersion.current) setShippingAddress(null); })
      .finally(() => { if (vigente && actual() && version === direccionVersion.current) setAddressLoading(false); });
    return () => { vigente = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Depende de la identidad del perfil y su ubicación; scope/actual se derivan de contextoKey y se recrean en cada render.
  }, [contextoKey, clientProfile?._id, clientProfile?.paisId, clientProfile?.departamentoId, clientProfile?.ciudadId]);

  // Recargas en vivo: silenciosas y aplazadas mientras se edita la dirección, porque repintar el campo
  // borraría lo escrito. Las pide `usePerfilDatosEnVivo`.
  const editando = useRef(false);
  useEffect(() => { editando.current = isEditingAddress; }, [isEditingAddress]);
  const pendiente = useRef({ perfil: false, direccion: false });
  /** Vuelve a leer el perfil de la sesión sin indicador de carga; conserva lo mostrado si falla. */
  const refrescarPerfil = async () => {
    // Sin perfil creado el formulario está en modo alta: repintarlo borraría lo que se esté digitando.
    if (!actual() || !habilitado || marcas.current.perfil !== scope || !clientProfile?._id) return;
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
    if (!actual() || !habilitado || marcas.current.direccion !== scope) return;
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
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Solo debe ejecutarse al terminar la edición de la dirección; los refrescos se recrean en cada render.
  }, [isEditingAddress]);

  const handleEditAddress = () => {
    if (!actual() || marcas.current.perfil !== scope || !clientProfile?._id) { toast.warning('Primero debes crear la información personal del perfil.'); return; }
    setIsEditingAddress(true);
  };
  const handleSaveAddress = async () => {
    if (!actual() || !habilitado || guardando.current) return;
    const direccion = direccionRef.current?.value?.trim() || '';
    if (!direccion) { toast.warning('Ingresa la nomenclatura completa de la dirección.'); direccionRef.current?.focus(); return; }
    guardando.current = true; ++direccionVersion.current; setAddressLoading(false); setAddressSaving(true);
    try {
      const response = await saveProfileShippingAddress({ direccion }); if (!actual()) return;
      marcar('direccion'); setShippingAddress(response.direccion);
      setLocalUser(prev => ({ ...prev, direccion: response.direccion.nomenclatura }));
      alertaScope.current = scope; setIsEditingAddress(false);
      toast.success(response.msg || 'Dirección de envío actualizada y relacionada con terceros.');
    } catch (error) { if (actual()) toast.error(error instanceof Error ? error.message : 'No fue posible guardar la dirección de envío.'); }
    finally { guardando.current = false; if (activo.current) setAddressSaving(false); }
  };
  const onProfileUpdate = async (profile: ClientProfile) => {
    if (!actual()) return;
    marcar('perfil'); setClientProfile(profile); syncClientProfile(profile); await loadClientProfile();
  };
  return {
    contextoKey,
    localUser: String(localUser._id) === String(user?._id) ? localUser : user ?? usuarioVacio,
    clientProfile: marcasVisibles.perfil === scope ? clientProfile : undefined,
    profileLoading, shippingAddress: marcasVisibles.direccion === scope ? shippingAddress : null,
    addressLoading, addressSaving, isEditingAddress, direccionRef,
    vistasMenuUsuario: marcasVisibles.vistas === scope ? vistasMenuUsuario : [],
    handleEditAddress, handleSaveAddress, handleCancelAddress: () => setIsEditingAddress(false), onProfileUpdate,
    refrescarPerfil, refrescarDireccion,
  };
}
