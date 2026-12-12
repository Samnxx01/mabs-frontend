import { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import type { ClientProfile } from '@/types/common';
import { mapPerfilClienteFromApi } from '@/app/utils/mapPerfilClienteFromApi';
import { API_BASE_URL, getPerfilSeguridadTipoDocumentos, getPerfilSeguridadListarTipoGenero, getPerfilSeguridadListarTipoNacionalidad, getPerfilSeguridadListarTipoPrefijo, getSeguridadListarPaisesDepartamentosCiudades, guardarPerfilCliente } from '@/app/services/perfil/perfilClienteFormService';
import { datosFormularioPerfil, fechaPerfilParaInput } from '@/app/services/perfil/perfilClienteFormulario';
import { coincideUbicacion, type TipoDocumento, type Genero, type Nacionalidad, type Prefijo, type Departamento, type Pais, DEPARTAMENTO_NOMBRES, type PerfilClienteFormProps } from '@/app/types/perfil/perfilCliente';

/** Coordina catalogos y guardado del perfil visible; no mezcla respuestas ni borradores de distintos propietarios. */
export function usePerfilClienteForm({ profile, profileLoading = false, onProfileUpdate, token, scopeKey }: PerfilClienteFormProps) {
  const clave = scopeKey || token || profile?._id || 'sesion-cookie';
  const contexto = useRef({ clave });
  if (contexto.current.clave !== clave) contexto.current = { clave };
  const scope = contexto.current, activo = useRef(false), operacion = useRef(false), catalogosScope = useRef<object | null>(null), formScope = useRef<object | null>(null);
  const actual = () => activo.current && contexto.current === scope;
  const [isEditing, setIsEditing] = useState(false), [saving, setSaving] = useState(false);
  const [tiposDocumento, setTiposDocumento] = useState<TipoDocumento[]>([]), [generos, setGeneros] = useState<Genero[]>([]);
  const [nacionalidades, setNacionalidades] = useState<Nacionalidad[]>([]), [prefijos, setPrefijos] = useState<Prefijo[]>([]);
  const [paises, setPaises] = useState<Pais[]>([]), [departamentos, setDepartamentos] = useState<Departamento[]>([]);
  const [filtroDepartamento, setFiltroDepartamento] = useState(''), [filtroCiudad, setFiltroCiudad] = useState(''), [filtroNacionalidad, setFiltroNacionalidad] = useState('');
  const [selectedTipoDoc, setSelectedTipoDoc] = useState(''), [selectedGenero, setSelectedGenero] = useState('');
  const [selectedNacionalidad, setSelectedNacionalidad] = useState(''), [selectedPrefijo, setSelectedPrefijo] = useState('');
  const [selectedPais, setSelectedPais] = useState('1'), [selectedDepartamento, setSelectedDepartamento] = useState(''), [selectedCiudad, setSelectedCiudad] = useState('');
  const nombreRef = useRef<HTMLInputElement>(null), apellidoRef = useRef<HTMLInputElement>(null), documentoRef = useRef<HTMLInputElement>(null);
  const telefonoRef = useRef<HTMLInputElement>(null), fechaNacimientoRef = useRef<HTMLInputElement>(null);
  useEffect(() => { activo.current = true; return () => { activo.current = false; }; }, []);

  useEffect(() => {
    let vigente = true;
    setIsEditing(false); setTiposDocumento([]); setGeneros([]); setNacionalidades([]); setPrefijos([]); setPaises([]); setDepartamentos([]);
    // Catalogos independientes: todos se solicitan al comenzar; un fallo no descarta las otras respuestas utiles.
    const cargar = async () => {
      const resultados = await Promise.allSettled([
        getPerfilSeguridadTipoDocumentos(API_BASE_URL), getPerfilSeguridadListarTipoGenero(API_BASE_URL),
        getPerfilSeguridadListarTipoNacionalidad(API_BASE_URL), getPerfilSeguridadListarTipoPrefijo(API_BASE_URL),
        getSeguridadListarPaisesDepartamentosCiudades(API_BASE_URL),
      ]);
      if (!vigente || !actual()) return;
      catalogosScope.current = scope;
      const valor = (i: number) => resultados[i].status === 'fulfilled' ? resultados[i].value : undefined;
      const doc = valor(0), genero = valor(1), nacionalidad = valor(2), prefijo = valor(3), lugar = valor(4);
      if (doc?.ok) setTiposDocumento(doc.tipos || []);
      if (genero?.ok) setGeneros(genero.generos || []);
      if (nacionalidad?.ok) setNacionalidades(nacionalidad.nacionalidades || []);
      if (prefijo?.ok) setPrefijos(prefijo.prefijos || []);
      if (lugar?.ok) { setPaises(lugar.pais ? [lugar.pais] : []); setDepartamentos(lugar.departamentos || []); }
      if (resultados.some(r => r.status === 'rejected' || !r.value?.ok)) toast.error('No se pudieron cargar todos los catálogos del formulario');
    };
    void cargar();
    return () => { vigente = false; };
  }, [scope]);

  /**
   * Vuelve a pedir los catálogos sin indicador de carga ni avisos. Solo cambia las listas que difieren, así
   * que no se reinicia el borrador ni las selecciones del formulario.
   */
  const recargarCatalogos = async () => {
    if (!actual() || catalogosScope.current !== scope) return;
    const resultados = await Promise.allSettled([
      getPerfilSeguridadTipoDocumentos(API_BASE_URL), getPerfilSeguridadListarTipoGenero(API_BASE_URL),
      getPerfilSeguridadListarTipoNacionalidad(API_BASE_URL), getPerfilSeguridadListarTipoPrefijo(API_BASE_URL),
      getSeguridadListarPaisesDepartamentosCiudades(API_BASE_URL),
    ]);
    if (!actual()) return;
    const valor = (i: number) => resultados[i].status === 'fulfilled' ? resultados[i].value : undefined;
    function aplicar<T>(guardar: (actualizar: (previo: T[]) => T[]) => void, lista: T[]) {
      guardar(previo => JSON.stringify(previo) === JSON.stringify(lista) ? previo : lista);
    }
    const doc = valor(0), genero = valor(1), nacionalidad = valor(2), prefijo = valor(3), lugar = valor(4);
    if (doc?.ok) aplicar<TipoDocumento>(setTiposDocumento, doc.tipos || []);
    if (genero?.ok) aplicar<Genero>(setGeneros, genero.generos || []);
    if (nacionalidad?.ok) aplicar<Nacionalidad>(setNacionalidades, nacionalidad.nacionalidades || []);
    if (prefijo?.ok) aplicar<Prefijo>(setPrefijos, prefijo.prefijos || []);
    if (lugar?.ok) { aplicar<Pais>(setPaises, lugar.pais ? [lugar.pais] : []); aplicar<Departamento>(setDepartamentos, lugar.departamentos || []); }
  };

  const aplicarPerfil = () => {
    formScope.current = scope;
    setSelectedTipoDoc(profile?.tipoDeIntendidad || ''); setSelectedGenero(profile?.genero || '');
    setSelectedNacionalidad(profile?.nacionalidad || ''); setSelectedPrefijo(profile?.prefijo || '');
    setSelectedPais(profile?.paisId || '1'); setSelectedDepartamento(profile?.departamentoId || ''); setSelectedCiudad(profile?.ciudadId || '');
    if (nombreRef.current) nombreRef.current.value = profile?.nombre_cliente || '';
    if (apellidoRef.current) apellidoRef.current.value = profile?.apellido || '';
    if (documentoRef.current) documentoRef.current.value = String(profile?.documentoIntentidad ?? '');
    if (telefonoRef.current) telefonoRef.current.value = String(profile?.telefono ?? '');
    if (fechaNacimientoRef.current) fechaNacimientoRef.current.value = fechaPerfilParaInput(profile?.fecha_nacimiento);
  };
  useEffect(() => {
    if (!actual() || profileLoading || ((isEditing || operacion.current) && formScope.current === scope)) return;
    aplicarPerfil();
    if (!profile && tiposDocumento.length) setIsEditing(true);
  }, [profile, profileLoading, tiposDocumento, scope]);
  const ciudades = useMemo(() => departamentos.find(d => d.departamentoId === selectedDepartamento)?.ciudades || [], [departamentos, selectedDepartamento]);
  const departamentosFiltrados = useMemo(() => departamentos.filter(d => coincideUbicacion(DEPARTAMENTO_NOMBRES[d.departamentoId] || d.departamentoId, filtroDepartamento)), [departamentos, filtroDepartamento]);
  const ciudadesFiltradas = useMemo(() => ciudades.filter(c => coincideUbicacion(c.nombre_ciudad, filtroCiudad)), [ciudades, filtroCiudad]);
  const nacionalidadesFiltradas = useMemo(() => {
    const sinTildes = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const termino = sinTildes(filtroNacionalidad.trim());
    return termino ? nacionalidades.filter(n => sinTildes(n.naciondalidadss || '').includes(termino)) : nacionalidades;
  }, [nacionalidades, filtroNacionalidad]);
  const handleEdit = () => { if (actual() && !operacion.current && !profileLoading) { aplicarPerfil(); setIsEditing(true); } };
  const handleCancel = () => { if (actual() && !operacion.current) { aplicarPerfil(); setIsEditing(false); } };
  const handleSave = async () => {
    if (!actual() || operacion.current || profileLoading || !isEditing) return;
    operacion.current = true; setSaving(true);
    const profileData = datosFormularioPerfil(profile, {
      nombre_cliente: nombreRef.current?.value, apellido: apellidoRef.current?.value, documentoIntentidad: documentoRef.current?.value,
      telefono: telefonoRef.current?.value, fecha_nacimiento: fechaNacimientoRef.current?.value,
    }, { genero: selectedGenero, tipoDeIntendidad: selectedTipoDoc, nacionalidad: selectedNacionalidad, prefijo: selectedPrefijo,
      paisId: selectedPais, departamentoId: selectedDepartamento, ciudadId: selectedCiudad });
    try {
      const isCreating = !profile?._id;
      const data = await guardarPerfilCliente(isCreating, profileData);
      if (!actual()) return;
      if (!data.ok) { toast.error('Error al guardar el perfil: ' + (data.msg || data.message || 'Error desconocido')); return; }
      const actualizado: ClientProfile = mapPerfilClienteFromApi(data.perfil) || {
        ...profile, ...profileData, documentoIntentidad: Number(profileData.documentoIntentidad) || 0, telefono: Number(profileData.telefono) || 0,
      };
      setIsEditing(false); onProfileUpdate(actualizado); toast.success(data.msg || 'Perfil guardado exitosamente');
    } catch (error) {
      if (actual()) toast.error(error instanceof Error ? error.message : 'Error al guardar el perfil. Por favor intenta nuevamente.');
    } finally { operacion.current = false; if (activo.current) setSaving(false); }
  };
  const catalogosVigentes = catalogosScope.current === scope;
  return {
    recargarCatalogos, formatDateForInput: fechaPerfilParaInput, departamentosFiltrados: catalogosVigentes ? departamentosFiltrados : [], ciudadesFiltradas: catalogosVigentes ? ciudadesFiltradas : [],
    nacionalidadesFiltradas: catalogosVigentes ? nacionalidadesFiltradas : [], nombreRef, apellidoRef, documentoRef, telefonoRef, fechaNacimientoRef,
    profileFormKey: profile?._id || String(profile?.documentoIntentidad || 'nuevo'), handleEdit, handleSave, handleCancel, isEditing: formScope.current === scope && isEditing, saving,
    tiposDocumento: catalogosVigentes ? tiposDocumento : [], generos: catalogosVigentes ? generos : [], nacionalidades: catalogosVigentes ? nacionalidades : [],
    prefijos: catalogosVigentes ? prefijos : [], paises: catalogosVigentes ? paises : [], ciudades: catalogosVigentes ? ciudades : [],
    filtroDepartamento, setFiltroDepartamento, filtroCiudad, setFiltroCiudad, selectedTipoDoc, setSelectedTipoDoc, selectedGenero, setSelectedGenero,
    selectedNacionalidad, setSelectedNacionalidad, filtroNacionalidad, setFiltroNacionalidad, selectedPrefijo, setSelectedPrefijo,
    selectedPais, setSelectedPais, selectedDepartamento, setSelectedDepartamento, selectedCiudad, setSelectedCiudad,
  };
}
