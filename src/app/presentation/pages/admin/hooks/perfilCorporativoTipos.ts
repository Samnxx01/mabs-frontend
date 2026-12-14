import { resolvePerfilCorporativoApiId, type PerfilCorporativoScopeOpcion } from '@/app/services/routesService';
import { format, parseISO, isValid } from 'date-fns';
import { resolveApiEntityId } from '@/app/utils/normalizeMongoId';

/** Tipos, constantes y utilidades de PerfilCorporativo, separados del componente y de su hook. */
/** Valores del formulario de perfil corporativo (alta y edición). */
export type PerfilFormState = {
    razon_social: string;
    titulo: string;
    descripcion: string;
    textoDerechosAutor: string;
    textoInformacionCookies: string;
    represeLegaEmpresa: string;
    nit_ruc_rtn: string;
    tipo_sociedad: string;
    direccion_empresa: string;
    direccion_empresa_relacion: string;
    movil_corporativo: string;
    descripcion_mision_empresa: string;
    descripcion_vision_empresa: string;
    fecha_constitucion: string;
    camara_comercio: string;
    publicar: boolean;
    estado: boolean;
};

/** Representante legal tal como lo devuelve el catálogo del backend (campos opcionales: la API es laxa). */
export interface RepresentanteCatalogo extends Record<string, unknown> {
    nombre_representante_legal?: string;
}

/** Sigla del tipo de sociedad (objeto anidado en `tipo_sociedad`). */
export interface TipoSociedadSigla extends Record<string, unknown> {
    tipo_sociedad?: string;
    nombre_sociedad?: string;
}

/** Tipo de sociedad del catálogo; `tipo_sociedad` puede venir como sigla en texto o como objeto. */
export interface TipoSociedadCatalogo extends Record<string, unknown> {
    nombre_sociedad?: string;
    tipo_sociedad?: string | TipoSociedadSigla | null;
}

/** Sede/dirección corporativa del catálogo. */
export interface DireccionCatalogo extends Record<string, unknown> {
    ciudad?: { nombre_ciudad?: string } | null;
    telefono_empresa?: string;
}

/** Perfil corporativo devuelto por la API (se leen solo los campos que la vista muestra). */
export interface PerfilCorporativoDato extends Record<string, unknown> {
    razon_social?: string;
    nit_ruc_rtn?: string;
    publicar?: boolean;
    tipo_sociedad?: TipoSociedadCatalogo | string | null;
}

export interface FormularioProps {
    data: PerfilFormState;
    setData: (data: PerfilFormState) => void;
    representantes: RepresentanteCatalogo[];
    tiposSociedad: TipoSociedadCatalogo[];
    direcciones: DireccionCatalogo[];
    /** Si true, la razón social se elige arriba con el select (no input). */
    ocultarRazonSocial?: boolean;
}


export const initialFormState: PerfilFormState = {
    razon_social: '',
    titulo: '',
    descripcion: '',
    textoDerechosAutor: '',
    textoInformacionCookies: '',
    represeLegaEmpresa: '',
    nit_ruc_rtn: '',
    tipo_sociedad: '',
    direccion_empresa: '',
    direccion_empresa_relacion: '',
    movil_corporativo: '',
    descripcion_mision_empresa: '',
    descripcion_vision_empresa: '',
    fecha_constitucion: '',
    camara_comercio: '',
    publicar: false,
    estado: true,
};


export function normalizeFechaPerfil(value: unknown): string {
    if (!value) return '';
    const raw = String(value).trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
    const parsed = parseISO(raw);
    if (isValid(parsed)) return format(parsed, 'yyyy-MM-dd');
    const fallback = new Date(raw);
    if (isValid(fallback)) return format(fallback, 'yyyy-MM-dd');
    return '';
}


export function perfilToUpdateForm(perfil: Record<string, unknown>): PerfilFormState {
    /** Texto del campo o cadena vacía cuando falta (misma regla `|| ''` que usaba el formulario). */
    const texto = (valor: unknown): string => (valor ? String(valor) : '');
    return {
        razon_social: texto(perfil.razon_social),
        titulo: texto(perfil.titulo),
        descripcion: texto(perfil.descripcion),
        textoDerechosAutor: texto(perfil.textoDerechosAutor),
        textoInformacionCookies: texto(perfil.textoInformacionCookies),
        represeLegaEmpresa: resolveApiEntityId(perfil.represeLegaEmpresa),
        nit_ruc_rtn: texto(perfil.nit_ruc_rtn),
        tipo_sociedad: resolveApiEntityId(perfil.tipo_sociedad),
        direccion_empresa: texto(perfil.direccion_empresa),
        direccion_empresa_relacion: resolveApiEntityId(perfil.direccion_empresa_relacion),
        movil_corporativo: texto(perfil.movil_corporativo),
        descripcion_mision_empresa: texto(perfil.descripcion_mision_empresa),
        descripcion_vision_empresa: texto(perfil.descripcion_vision_empresa),
        fecha_constitucion: normalizeFechaPerfil(perfil.fecha_constitucion),
        camara_comercio: texto(perfil.camara_comercio),
        publicar: perfil.publicar === true,
        estado: perfil.estado === undefined || perfil.estado === null ? true : Boolean(perfil.estado),
    };
}


export function opcionDesdePerfil(perfil: Record<string, unknown>): PerfilCorporativoScopeOpcion {
    const id = resolvePerfilCorporativoApiId(perfil);
    const razonSocial = String(perfil.razon_social || '').trim();
    return {
        id,
        perfilCorporativoId: id,
        label: razonSocial || id,
        razonSocial,
        publicar: perfil.publicar === true,
    };
}
