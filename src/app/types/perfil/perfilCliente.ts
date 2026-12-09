import { ClientProfile } from '@/types/common';

/** Tipos, constantes y utilidades de PerfilClienteForm, separados del componente y de su hook. */
export const normalizarFiltroUbicacion = (texto: string): string => texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('es')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();


export const coincideUbicacion = (nombre: string, filtro: string): boolean =>
    normalizarFiltroUbicacion(filtro).split(/\s+/).filter(Boolean)
        .every((palabra) => normalizarFiltroUbicacion(nombre).includes(palabra));


export interface TipoDocumento {
    tipos: string;
    nombreDocumento: string;
    iud: string;
}


export interface Genero {
    nombre_genero: string;
    iud: string;
}


export interface Nacionalidad {
    naciondalidadss: string;
    siglaNaciona: string;
    iud: string;
}


export interface Prefijo {
    iud: string;
    prefijoTelefonicoPais: string;
}


export interface Departamento {
    departamentoId: string;
    codigo_postal: string;
    ciudades: Ciudad[];
}


export interface Ciudad {
    ciudadId: string;
    nombre_ciudad: string;
}


export interface Pais {
    Id: string;
    nombre_pais: string;
    codigoISO2: string;
}

// Mapeo de IDs de departamento a sus nombres reales

export const DEPARTAMENTO_NOMBRES: Record<string, string> = {
    '1': 'Amazonas',
    '2': 'Antioquia',
    '3': 'Arauca',
    '4': 'Atlántico',
    '5': 'Bogotá D.C.',
    '6': 'Bolívar',
    '7': 'Boyacá',
    '8': 'Caldas',
    '9': 'Caquetá',
    '10': 'Casanare',
    '11': 'Cauca',
    '12': 'Cesar',
    '13': 'Chocó',
    '14': 'Córdoba',
    '15': 'Cundinamarca',
    '16': 'Guainía',
    '17': 'Guaviare',
    '18': 'Huila',
    '19': 'La Guajira',
    '20': 'Magdalena',
    '21': 'Meta',
    '22': 'Nariño',
    '23': 'Norte de Santander',
    '24': 'Putumayo',
    '25': 'Quindío',
    '26': 'Risaralda',
    '27': 'San Andrés y Providencia',
    '28': 'Santander',
    '29': 'Sucre',
    '30': 'Tolima',
    '31': 'Valle del Cauca',
    '32': 'Vaupés',
    '33': 'Vichada'
};

/**
 * Props del componente PerfilClienteForm
 * @property {ClientProfile | null} profile - Datos del perfil del cliente (null durante la carga)
 * @property {function} onProfileUpdate - Callback que se ejecuta cuando se guardan los cambios
 * @property {string} token - Token de autenticación del usuario
 */

export interface PerfilClienteFormProps {
    profile: ClientProfile | null;
    profileLoading?: boolean;
    onProfileUpdate: (updatedProfile: ClientProfile) => void;
    token?: string;
    /** Identidad estable del propietario; renovar el JWT no descarta el borrador. */
    scopeKey?: string;
}

/**
 * Componente PerfilClienteForm
 * 
 * Formulario para visualizar y editar el perfil del cliente.
 * Maneja 9 campos editables y permite guardar/cancelar cambios.
 * 
 * Campos editables:
 * - Información personal: nombre_cliente, apellido, documento, teléfono, género, fecha_nacimiento
 * - Ubicación: país, departamento, ciudad
 * 
 * Características:
 * - Modo lectura/edición con estado local (isEditing)
 * - Inputs no controlados usando refs para mejor rendimiento
 * - Validación y parseo de campos numéricos (documento, teléfono)
 * - Estado de carga mientras se obtienen datos del servidor
 */

export const catalogItemId = (item: { iud?: string; _id?: string }) =>
    item.iud || item._id || '';
