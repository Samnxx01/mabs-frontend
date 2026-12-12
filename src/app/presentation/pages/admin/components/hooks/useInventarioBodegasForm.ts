import type React from 'react';
import {
  conCiudad,
  conDepartamento,
  conMunicipioExtra,
  getDepartamentoNombre,
  normalizeBodegaForm,
  type BodegaFormState,
  type CiudadRow,
  type GeoDepartamentoRow,
} from '@/app/services/inventario/bodegaFormulario';

type Args = {
  bodegaForm?: BodegaFormState;
  setBodegaForm: React.Dispatch<React.SetStateAction<BodegaFormState>>;
  bodegaDepartamentos: GeoDepartamentoRow[];
  bodegaCiudades: CiudadRow[];
  departamentoNombres: Record<string, string>;
};

/**
 * Lectura y edición del formulario de bodegas. El estado vive en useInventario (llega por props);
 * este hook solo deriva lo que se pinta y aplica las transiciones.
 */
export function useInventarioBodegasForm({
  bodegaForm: rawBodegaForm,
  setBodegaForm,
  bodegaDepartamentos,
  bodegaCiudades,
  departamentoNombres,
}: Args) {
  const bodegaForm = normalizeBodegaForm(rawBodegaForm);
  const departamentoCabecera = bodegaDepartamentos.find((d) => String(d.departamentoId) === String(bodegaForm.depId));
  const ciudadCabecera = bodegaCiudades.find((c) => String(c.ciudadId) === String(bodegaForm.ciudadId));

  /** Departamentos con su nombre ya resuelto. */
  const departamentos = bodegaDepartamentos.map((d) => ({
    departamentoId: d.departamentoId,
    nombre: getDepartamentoNombre(d, departamentoNombres),
  }));

  /** Municipios del departamento, indicando la cabecera y los marcados como cobertura. */
  const municipios = bodegaCiudades.map((c) => {
    const esPrincipal = String(c.ciudadId) === String(bodegaForm.ciudadId);
    const marcadoExtra = bodegaForm.municipiosExtra.some((id) => String(id) === String(c.ciudadId));
    return { ciudadId: c.ciudadId, nombre: c.nombre_ciudad, esPrincipal, marcado: esPrincipal || marcadoExtra };
  });

  return {
    bodegaForm,
    departamentos,
    municipios,
    nombreDepartamentoCabecera: departamentoCabecera
      ? getDepartamentoNombre(departamentoCabecera, departamentoNombres)
      : bodegaForm.depId,
    nombreCiudadCabecera: ciudadCabecera?.nombre_ciudad,
    totalCobertura: 1 + bodegaForm.municipiosExtra.length,
    cambiarNombre: (nombre: string) => setBodegaForm((prev) => ({ ...normalizeBodegaForm(prev), nombre })),
    cambiarDescripcion: (descripcion: string) => setBodegaForm((prev) => ({ ...normalizeBodegaForm(prev), descripcion })),
    cambiarDepartamento: (depId: string) => setBodegaForm((prev) => conDepartamento(prev, depId)),
    cambiarCiudad: (ciudadId: string) => setBodegaForm((prev) => conCiudad(prev, ciudadId, bodegaCiudades)),
    alternarMunicipio: (ciudadId: string, marcado: boolean) => setBodegaForm((prev) => conMunicipioExtra(prev, ciudadId, marcado)),
    cambiarEstado: (estado: boolean) => setBodegaForm((prev) => ({ ...normalizeBodegaForm(prev), estado })),
  };
}
