import React, { useState, useEffect } from 'react';
import { ClientProfile } from "@/types/common";
import { toast } from 'react-toastify';
import { mapPerfilClienteFromApi } from "@/app/utils/mapPerfilClienteFromApi";
import { getPerfilSeguridadTipoDocumentos, getPerfilSeguridadListarTipoGenero, getPerfilSeguridadListarTipoNacionalidad, getPerfilSeguridadListarTipoPrefijo, getSeguridadListarPaisesDepartamentosCiudades, getApi } from "@/app/services/perfil/perfilClienteFormService";
import { coincideUbicacion, TipoDocumento, Genero, Nacionalidad, Prefijo, Departamento, Ciudad, Pais, DEPARTAMENTO_NOMBRES, PerfilClienteFormProps } from "@/app/services/perfil/perfilClienteFormUtils";

/**
 * Estado, efectos y acciones de PerfilClienteForm. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function usePerfilClienteForm(props: PerfilClienteFormProps) {
  const { profile, profileLoading = false, onProfileUpdate, token } = props;

  // Normaliza fechas ISO a formato input date (YYYY-MM-DD)
  const formatDateForInput = (value?: string): string => {
    if (!value) return '';
    // Evita desfases de zona horaria tomando solo la porción de fecha
    return value.split('T')[0] || '';
  };


  // --- ESTADO LOCAL ---
  const [isEditing, setIsEditing] = useState(false);

  const [tiposDocumento, setTiposDocumento] = useState<TipoDocumento[]>([]);

  const [generos, setGeneros] = useState<Genero[]>([]);

  const [nacionalidades, setNacionalidades] = useState<Nacionalidad[]>([]);

  const [prefijos, setPrefijos] = useState<Prefijo[]>([]);

  const [paises, setPaises] = useState<Pais[]>([]);

  const [departamentos, setDepartamentos] = useState<Departamento[]>([]);

  const [ciudades, setCiudades] = useState<Ciudad[]>([]);

  const [filtroDepartamento, setFiltroDepartamento] = useState('');

  const [filtroCiudad, setFiltroCiudad] = useState('');

  const departamentosFiltrados = React.useMemo(() => departamentos.filter((dept) =>
    coincideUbicacion(DEPARTAMENTO_NOMBRES[dept.departamentoId] || dept.departamentoId, filtroDepartamento)
  ), [departamentos, filtroDepartamento]);

  const ciudadesFiltradas = React.useMemo(() => ciudades.filter((ciudad) =>
    coincideUbicacion(ciudad.nombre_ciudad, filtroCiudad)
  ), [ciudades, filtroCiudad]);

  const [selectedTipoDoc, setSelectedTipoDoc] = useState<string>('');

  const [selectedGenero, setSelectedGenero] = useState<string>('');

  const [selectedNacionalidad, setSelectedNacionalidad] = useState<string>('');

  const [filtroNacionalidad, setFiltroNacionalidad] = useState<string>('');

  // Sin tildes ni mayúsculas: «colom» encuentra «Colombiana».
  const sinTildes = (texto: string): string => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  const nacionalidadesFiltradas = React.useMemo(() => {
    const termino = sinTildes(filtroNacionalidad.trim());
    if (!termino) return nacionalidades;
    return nacionalidades.filter((n) => sinTildes(n.naciondalidadss || '').includes(termino));
  }, [nacionalidades, filtroNacionalidad]);

  const [selectedPrefijo, setSelectedPrefijo] = useState<string>('');

  const [selectedPais, setSelectedPais] = useState<string>('1');

  const [selectedDepartamento, setSelectedDepartamento] = useState<string>('');

  const [selectedCiudad, setSelectedCiudad] = useState<string>('');


  // --- REFS PARA INPUTS NO CONTROLADOS ---
  // Usamos refs en lugar de estado controlado para mejor rendimiento
  // y para evitar re-renders innecesarios en cada keystroke
  
  // Refs para información personal
  const nombreRef = React.useRef<HTMLInputElement>(null);

  const apellidoRef = React.useRef<HTMLInputElement>(null);

  const documentoRef = React.useRef<HTMLInputElement>(null);

  const telefonoRef = React.useRef<HTMLInputElement>(null);

  const fechaNacimientoRef = React.useRef<HTMLInputElement>(null);
  

  // Refs para ubicación ya no son necesarios - usamos Select controlados

  // --- CARGAR DATOS DEL BACKEND ---
  useEffect(() => {
    const fetchData = async () => {
      try {
        const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';

        // Cargar tipos de documento
        const tiposData = await getPerfilSeguridadTipoDocumentos(API_BASE_URL);
        if (tiposData.ok) {
          setTiposDocumento(tiposData.tipos);
        }

        // Cargar géneros
        const generosData = await getPerfilSeguridadListarTipoGenero(API_BASE_URL);
        if (generosData.ok) {
          setGeneros(generosData.generos);
        }

        // Cargar nacionalidades
        const nacionalidadesData = await getPerfilSeguridadListarTipoNacionalidad(API_BASE_URL);
        if (nacionalidadesData.ok) {
          setNacionalidades(nacionalidadesData.nacionalidades);
        }

        // Cargar prefijos telefónicos
        const prefijosData = await getPerfilSeguridadListarTipoPrefijo(API_BASE_URL);
        if (prefijosData.ok) {
          setPrefijos(prefijosData.prefijos);
        }

        // Cargar departamentos y ciudades
        const locationData = await getSeguridadListarPaisesDepartamentosCiudades(API_BASE_URL);
        if (locationData.ok) {
          // Guardar el país desde la respuesta
          if (locationData.pais) {
            setPaises([locationData.pais]);
          }
          setDepartamentos(locationData.departamentos);
        }
      } catch (error) {
        console.error('Error al cargar datos:', error);
        toast.error('Error al cargar datos del formulario');
      }
    };

    fetchData();
  }, [token]);


  const profileFormKey =
    profile?._id || String(profile?.documentoIntentidad || 'nuevo');


  // Actualizar selects e inputs cuando llega el perfil desde la API
  useEffect(() => {
    if (!profile) return;

    setSelectedTipoDoc(profile.tipoDeIntendidad || '');
    setSelectedGenero(profile.genero || '');
    setSelectedNacionalidad(profile.nacionalidad || '');
    setSelectedPrefijo(profile.prefijo || '');
    setSelectedPais(profile.paisId || '1');
    setSelectedDepartamento(profile.departamentoId || '');
    setSelectedCiudad(profile.ciudadId || '');

    if (nombreRef.current) nombreRef.current.value = profile.nombre_cliente || '';
    if (apellidoRef.current) apellidoRef.current.value = profile.apellido || '';
    if (documentoRef.current) {
      documentoRef.current.value = String(profile.documentoIntentidad ?? '');
    }
    if (telefonoRef.current) telefonoRef.current.value = String(profile.telefono ?? '');
    if (fechaNacimientoRef.current) {
      fechaNacimientoRef.current.value = formatDateForInput(profile.fecha_nacimiento);
    }
  }, [profile, profileFormKey]);


  // Actualizar ciudades cuando cambia el departamento seleccionado
  useEffect(() => {
    if (selectedDepartamento) {
      const dept = departamentos.find(d => d.departamentoId === selectedDepartamento);
      if (dept) {
        setCiudades(dept.ciudades);
      }
    } else {
      setCiudades([]);
    }
  }, [selectedDepartamento, departamentos]);
  

  // --- HANDLER: ACTIVAR MODO EDICIÓN ---
  // Cambia el formulario de modo lectura a modo edición
  const handleEdit = () => {
    setIsEditing(true);
  };


  // --- HANDLER: GUARDAR CAMBIOS ---
  // Recopila los valores de todos los refs, construye el objeto actualizado
  // y lo envía al componente padre a través del callback onProfileUpdate
  const handleSave = async () => {
    try {
      // Construir objeto base para enviar al backend según el schema
      const profileData: any = {
        nombre_cliente: (nombreRef.current?.value || profile?.nombre_cliente || '').trim(),
        apellido: (apellidoRef.current?.value || profile?.apellido || '').trim(),
        genero: selectedGenero || profile?.genero || '',
        tipoDeIntendidad: selectedTipoDoc || profile?.tipoDeIntendidad || '',
        documentoIntentidad: (documentoRef.current?.value || profile?.documentoIntentidad || '').toString(),
        telefono: (telefonoRef.current?.value || profile?.telefono || '').toString(),
        fecha_nacimiento: fechaNacimientoRef.current?.value || profile?.fecha_nacimiento || '',
        paisId: selectedPais || profile?.paisId || '1',
        departamentoId: selectedDepartamento || profile?.departamentoId || '',
        ciudadId: selectedCiudad || profile?.ciudadId || '',
      };

      // Solo agregar campos opcionales si tienen valores válidos
      if (selectedNacionalidad || profile?.nacionalidad) {
        profileData.nacionalidad = selectedNacionalidad || profile?.nacionalidad || '';
      }

      if (selectedPrefijo || profile?.prefijo) {
        profileData.prefijo = selectedPrefijo || profile?.prefijo || '';
      }

      // Determinar si es creación o actualización
      const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api';
      const isCreating = !profile?._id;
      const endpoint = isCreating 
        ? `${API_BASE_URL}/perfil/seguridad/usuario`
        : `${API_BASE_URL}/perfil/seguridad/actualizar/PerfilUsuario`;

      // Enviar al backend usando apiFetch
      const data = await getApi(endpoint, isCreating, profileData);

      if (data.ok) {
        const perfilPersistido = mapPerfilClienteFromApi(data.perfil);
        // Construir el perfil actualizado para el callback
        const updatedProfile: ClientProfile = perfilPersistido || {
          nombre_cliente: profileData.nombre_cliente,
          apellido: profileData.apellido,
          genero: profileData.genero,
          tipoDeIntendidad: profileData.tipoDeIntendidad,
          documentoIntentidad: Number(profileData.documentoIntentidad) || 0,
          telefono: Number(profileData.telefono) || 0,
          fecha_nacimiento: profileData.fecha_nacimiento,
          nacionalidad: profileData.nacionalidad,
          prefijo: profileData.prefijo,
          paisId: profileData.paisId,
          departamentoId: profileData.departamentoId,
          ciudadId: profileData.ciudadId,
        };
        
        // Enviar datos actualizados al componente padre
        onProfileUpdate(updatedProfile);
        
        // Volver a modo lectura
        setIsEditing(false);
        
        toast.success(data.msg || 'Perfil guardado exitosamente');
      } else {
        console.error('Error al guardar perfil:', data.message);
        toast.error('Error al guardar el perfil: ' + (data.message || 'Error desconocido'));
      }
    } catch (error: any) {
      console.error('Error en handleSave:', error);
      toast.error(error.message || 'Error al guardar el perfil. Por favor intenta nuevamente.');
    }
  };


  // --- HANDLER: CANCELAR EDICIÓN ---
  // Descarta los cambios y vuelve a modo lectura
  // Los inputs se resetean automáticamente al cambiar la key basada en isEditing
  const handleCancel = () => {
    setIsEditing(false);
  };


  useEffect(() => {
    if (profileLoading) return;
    if (!profile) {
      if (tiposDocumento.length > 0) setIsEditing(true);
      return;
    }
    setIsEditing(false);
  }, [profile, profileLoading, tiposDocumento]);

  return {
    formatDateForInput,
    departamentosFiltrados,
    ciudadesFiltradas,
    nacionalidadesFiltradas,
    nombreRef,
    apellidoRef,
    documentoRef,
    telefonoRef,
    fechaNacimientoRef,
    profileFormKey,
    handleEdit,
    handleSave,
    handleCancel,
    isEditing,
    tiposDocumento,
    generos,
    nacionalidades,
    prefijos,
    paises,
    ciudades,
    filtroDepartamento,
    setFiltroDepartamento,
    filtroCiudad,
    setFiltroCiudad,
    selectedTipoDoc,
    setSelectedTipoDoc,
    selectedGenero,
    setSelectedGenero,
    selectedNacionalidad,
    setSelectedNacionalidad,
    filtroNacionalidad,
    setFiltroNacionalidad,
    selectedPrefijo,
    setSelectedPrefijo,
    selectedPais,
    setSelectedPais,
    selectedDepartamento,
    setSelectedDepartamento,
    selectedCiudad,
    setSelectedCiudad,
  };
}
