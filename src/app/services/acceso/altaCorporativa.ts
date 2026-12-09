import type { FormularioAltaCorporativa } from '@/app/types/acceso/altaCorporativa';
import type { CreateUsuarioCorporativoData } from '@/app/services/tenantUsuariosService';

/** Conserva datos personales y construye el contrato anidado que validan Route/Service del backend. */
export function construirAltaCorporativa(form: FormularioAltaCorporativa): CreateUsuarioCorporativoData {
  if (!form.tipoContrato || !form.fechaInicio) throw new Error('Selecciona el contrato y su fecha de inicio.');
  if (form.tipoContrato !== 'INDEFINIDO' && !form.fechaFin) throw new Error('Indica la fecha de fin del contrato.');
  const tieneEstudios = form.tieneEstudios === 'si';
  if (tieneEstudios && (!form.estudios || !form.institucion.trim())) throw new Error('Indica el nivel y la institución educativa.');
  if (tieneEstudios && form.estudios === 'PREGRADO' && !form.titulo.trim()) throw new Error('Indica el título profesional.');
  return {
    correo: form.correo, password: form.password, nombre: form.nombre, apellido: form.apellido, cc: form.cc,
    telefono: form.telefono, direccion: form.direccion, rh: form.rh, fecha_nacimiento: form.fecha_nacimiento,
    ...(form.cargo ? { cargo: form.cargo } : {}), tieneEstudios,
    ...(tieneEstudios ? { estudios: { nivel: form.estudios, institucion: form.institucion.trim(), ...(form.titulo.trim() ? { titulo: form.titulo.trim() } : {}) } } : {}),
    tipoContrato: { tipo: form.tipoContrato, fechaInicio: form.fechaInicio, fechaFin: form.tipoContrato === 'INDEFINIDO' ? null : form.fechaFin },
  };
}
