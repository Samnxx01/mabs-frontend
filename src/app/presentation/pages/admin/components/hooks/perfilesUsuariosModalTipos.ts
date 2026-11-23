import { type PerfilUsuarioFila, type TipoPerfil } from '@/app/services/perfilesUsuariosService';

/** Tipos, constantes y utilidades de PerfilesUsuariosModal, separados del componente y de su hook. */
export type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Se llama tras guardar o cambiar el estado, para que la lista de usuarios se actualice. */
  onChanged?: () => void;
};


export const TIPOS: Array<{ tipo: TipoPerfil; etiqueta: string }> = [
  { tipo: 'SUPER_ADMIN', etiqueta: 'Super Admin (SA)' },
  { tipo: 'TENANT_GLOBAL', etiqueta: 'Tenant Global (TG)' },
  { tipo: 'CLIENTE', etiqueta: 'Clientes' },
];


export type CampoForm = { clave: string; etiqueta: string; tipo?: 'text' | 'date' | 'tel' };

export const CAMPOS_PERSONAL: CampoForm[] = [
  { clave: 'nombre', etiqueta: 'Nombre' },
  { clave: 'apellido', etiqueta: 'Apellido' },
  { clave: 'cc', etiqueta: 'Cédula' },
  { clave: 'telefono', etiqueta: 'Teléfono', tipo: 'tel' },
  { clave: 'direccion', etiqueta: 'Dirección' },
  { clave: 'rh', etiqueta: 'RH (A+, O-, …)' },
  { clave: 'fecha_nacimiento', etiqueta: 'Fecha de nacimiento', tipo: 'date' },
];

export const CAMPOS_CLIENTE: CampoForm[] = [
  { clave: 'nombre_cliente', etiqueta: 'Nombre' },
  { clave: 'apellido', etiqueta: 'Apellido' },
  { clave: 'telefono', etiqueta: 'Teléfono', tipo: 'tel' },
  { clave: 'fecha_nacimiento', etiqueta: 'Fecha de nacimiento', tipo: 'date' },
];


export const valoresIniciales = (fila: PerfilUsuarioFila): Record<string, string> => ({
  nombre: fila.nombre,
  nombre_cliente: fila.nombre,
  apellido: fila.apellido,
  cc: fila.documento,
  telefono: fila.telefono,
  direccion: fila.direccion,
  rh: fila.rh,
  fecha_nacimiento: fila.fechaNacimiento ? String(fila.fechaNacimiento).slice(0, 10) : '',
});
