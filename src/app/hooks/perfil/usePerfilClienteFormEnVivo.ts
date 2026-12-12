import { useContenidoPublicoEnVivo } from '@/app/realtime/contenidoPublicoRealtime';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { catalogItemId, DEPARTAMENTO_NOMBRES, type PerfilClienteFormProps } from '@/app/types/perfil/perfilCliente';
import { usePerfilClienteForm } from './usePerfilClienteForm';

/**
 * `usePerfilClienteForm` con los catálogos al día (documentos, géneros, nacionalidades y ubicaciones).
 * El perfil mostrado llega por props y lo actualiza `usePerfilDatosEnVivo`.
 * @param props Las mismas de `usePerfilClienteForm`.
 * @returns Lo mismo que `usePerfilClienteForm`, el cambio de departamento y las etiquetas de lectura.
 */
export function usePerfilClienteFormEnVivo(props: PerfilClienteFormProps) {
  const formulario = usePerfilClienteForm(props);
  const recargar = (): void => { void formulario.recargarCatalogos(); };
  useEventoRealtime('catalogosPerfil', recargar);
  useContenidoPublicoEnVivo('ubicacion-colombia', recargar);

  /** Cambiar de departamento invalida la ciudad elegida y su filtro. */
  const cambiarDepartamento = (value: string): void => {
    formulario.setSelectedDepartamento(value);
    formulario.setSelectedCiudad('');
    formulario.setFiltroCiudad('');
  };

  /** Texto que muestra cada lista cuando el formulario está en modo lectura. */
  const etiquetas = {
    tipoDocumento: formulario.tiposDocumento.find(t => catalogItemId(t) === formulario.selectedTipoDoc)?.nombreDocumento || formulario.selectedTipoDoc,
    prefijo: formulario.prefijos.find(p => p.iud === formulario.selectedPrefijo)?.prefijoTelefonicoPais || formulario.selectedPrefijo,
    genero: formulario.generos.find(g => g.iud === formulario.selectedGenero)?.nombre_genero || props.profile?.genero || '',
    nacionalidad: formulario.nacionalidades.find(n => n.iud === formulario.selectedNacionalidad)?.naciondalidadss || formulario.selectedNacionalidad,
    pais: formulario.paises.find(p => p.Id === formulario.selectedPais)?.nombre_pais || 'Colombia',
    departamento: DEPARTAMENTO_NOMBRES[formulario.selectedDepartamento] || formulario.selectedDepartamento,
    ciudad: formulario.ciudades.find(c => c.ciudadId === formulario.selectedCiudad)?.nombre_ciudad || formulario.selectedCiudad,
  };

  return { ...formulario, cambiarDepartamento, etiquetas };
}
