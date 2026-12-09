/** Estado visual del formulario; las reglas y el payload del API se construyen en el Service. */
export interface FormularioAltaCorporativa {
  correo: string; password: string; nombre: string; apellido: string; cc: string;
  telefono: string; direccion: string; rh: string; fecha_nacimiento: string; cargo: string;
  tieneEstudios: string; estudios: string; institucion: string; titulo: string;
  tipoContrato: string; fechaInicio: string; fechaFin: string;
}

export const FORMULARIO_CORPORATIVO_VACIO: FormularioAltaCorporativa = {
  correo: '', password: '', nombre: '', apellido: '', cc: '', telefono: '', direccion: '', rh: '',
  fecha_nacimiento: '', cargo: '', tieneEstudios: 'no', estudios: '', institucion: '', titulo: '',
  tipoContrato: '', fechaInicio: '', fechaFin: '',
};
