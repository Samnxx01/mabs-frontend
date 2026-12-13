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
  // El ámbito es un objeto nuevo por propietario; se renueva durante el render al comparar con la clave previa (sin escribir refs).
  const [ambito, setAmbito] = useState({ clave });
  let scope = ambito;
  if (ambito.clave !== clave) { scope = { clave }; setAmbito(scope); }
  const contexto = useRef(scope), activo = useRef(false), operacion = useRef(false);
  // Marcas de propiedad por ámbito: el ref sirve a las funciones asíncronas y el estado espeja la marca para el render.
  const marcas = useRef<{ catalogos?: object; form?: object }>({});
  const [marcasVisibles, setMarcasVisibles] = useState<{ catalogos?: object; form?: object }>({});
  const marcar = (campo: 'catalogos' | 'form') => {
    marcas.current[campo] = scope;
    setMarcasVisibles(previo => previo[campo] === scope ? previo : { ...previo, [campo]: scope });
  };
  const actual = () => activo.current && contexto.current === scope;
  const [isEditing, setIsEditing] = useState(false), [saving, setSaving] = useState(false);
  const [tiposDocumento, setTiposDocumento] = useState<TipoDocumento[]>([]), [generos, setGeneros] = useState<Genero[]>([]);
  const [nacionalidades, setNacionalidades] = useState<Nacionalidad[]>([]), [prefijos, setPrefijos] = useState<Prefijo[]>([]);
  const [paises, setPaises] = useState<Pais[]>([]), [departamentos, setDepartamentos] = useState<Departamento[]>([]);
  const [filtroDepartamento, setFiltroDepartamento] = useState(''), [filtroCiudad, setFiltroCiudad] = useState(''), [filtroNacionalidad, setFiltroNacionalidad] = useState('');
  const [selectedTipoDoc, setSelectedTipoDoc] = useState(''), [selectedGenero, setSelectedGenero] = useState('');
  const [selectedNacionalidad, setSelectedNacionalidad] = useState(''), [selectedPrefijo, setSelectedPrefijo] = useState('');
  const [selectedPais, setSelectedPais] = useState('1'), [selectedDepartamento, setSelectedDepartamento] = useState(''), [selectedCiudad, setSelectedCiudad] = useState('');
  // Al cambiar de propietario (el ámbito se acaba de renovar arriba) se descartan edición y catálogos del anterior durante el render.
  if (scope !== ambito) { setIsEditing(false); setTiposDocumento([]); setGeneros([]); setNacionalidades([]); setPrefijos([]); setPaises([]); setDepartamentos([]); }
  // Sin perfil creado y con catálogos, el formulario entra en edición: se decide durante el render al cambiar esas entradas.
  const [entradas, setEntradas] = useState({ profile, profileLoading, tiposDocumento, scope });
  // En el render en que cambia el propietario los catálogos anteriores aún no se han vaciado: se evalúa en el siguiente.
  if (scope === ambito && (entradas.profile !== profile || entradas.profileLoading !== profileLoading
    || entradas.tiposDocumento !== tiposDocumento || entradas.scope !== scope)) {
    setEntradas({ profile, profileLoading, tiposDocumento, scope });
    if (!profileLoading && !profile && tiposDocumento.length) setIsEditing(true);
  }
  const nombreRef = useRef<HTMLInputElement>(null), apellidoRef = useRef<HTMLInputElement>(null), documentoRef = useRef<HTMLInputElement>(null);
  const telefonoRef = useRef<HTMLInputElement>(null), fechaNacimientoRef = useRef<HTMLInputElement>(null);
  useEffect(() => { activo.current = true; return () => { activo.current = false; }; }, []);
  // El ámbito vigente se sincroniza antes que el resto de efectos (se declara primero).
  useEffect(() => { contexto.current = scope; });

  useEffect(() => {
    let vigente = true;
    // Catalogos independientes: todos se solicitan al comenzar; un fallo no descarta las otras respuestas utiles.
    const cargar = async () => {
      const resultados = await Promise.allSettled([
        getPerfilSeguridadTipoDocumentos(API_BASE_URL), getPerfilSeguridadListarTipoGenero(API_BASE_URL),
        getPerfilSeguridadListarTipoNacionalidad(API_BASE_URL), getPerfilSeguridadListarTipoPrefijo(API_BASE_URL),
        getSeguridadListarPaisesDepartamentosCiudades(API_BASE_URL),
      ]);
      if (!vigente || !actual()) return;
      marcar('catalogos');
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
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Los catálogos se piden una vez por ámbito; actual() se deriva de scope y se recrea en cada render.
  }, [scope]);

  /**
   * Vuelve a pedir los catálogos sin indicador de carga ni avisos. Solo cambia las listas que difieren, así
   * que no se reinicia el borrador ni las selecciones del formulario.
   */
  const recargarCatalogos = async () => {
    if (!actual() || marcas.current.catalogos !== scope) return;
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
    marcar('form');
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
    if (!actual() || profileLoading || ((isEditing || operacion.current) && marcas.current.form === scope)) return;
    aplicarPerfil();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- Repintar el perfil solo cuando cambian estos datos; isEditing/aplicarPerfil se excluyen para no borrar lo que el usuario escribe.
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
  const catalogosVigentes = marcasVisibles.catalogos === scope;
  return {
    recargarCatalogos, formatDateForInput: fechaPerfilParaInput, departamentosFiltrados: catalogosVigentes ? departamentosFiltrados : [], ciudadesFiltradas: catalogosVigentes ? ciudadesFiltradas : [],
    nacionalidadesFiltradas: catalogosVigentes ? nacionalidadesFiltradas : [], nombreRef, apellidoRef, documentoRef, telefonoRef, fechaNacimientoRef,
    profileFormKey: profile?._id || String(profile?.documentoIntentidad || 'nuevo'), handleEdit, handleSave, handleCancel, isEditing: marcasVisibles.form === scope && isEditing, saving,
    tiposDocumento: catalogosVigentes ? tiposDocumento : [], generos: catalogosVigentes ? generos : [], nacionalidades: catalogosVigentes ? nacionalidades : [],
    prefijos: catalogosVigentes ? prefijos : [], paises: catalogosVigentes ? paises : [], ciudades: catalogosVigentes ? ciudades : [],
    filtroDepartamento, setFiltroDepartamento, filtroCiudad, setFiltroCiudad, selectedTipoDoc, setSelectedTipoDoc, selectedGenero, setSelectedGenero,
    selectedNacionalidad, setSelectedNacionalidad, filtroNacionalidad, setFiltroNacionalidad, selectedPrefijo, setSelectedPrefijo,
    selectedPais, setSelectedPais, selectedDepartamento, setSelectedDepartamento, selectedCiudad, setSelectedCiudad,
  };
}
