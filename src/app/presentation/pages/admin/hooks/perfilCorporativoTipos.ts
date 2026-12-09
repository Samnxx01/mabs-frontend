import { resolvePerfilCorporativoApiId, type PerfilCorporativoScopeOpcion } from '@/app/services/routesService';
import { format, parseISO, isValid } from 'date-fns';
import { resolveApiEntityId } from '@/app/utils/normalizeMongoId';

/** Tipos, constantes y utilidades de PerfilCorporativo, separados del componente y de su hook. */
export interface FormularioProps {
    data: any;
    setData: (data: any) => void;
    representantes: any[];
    tiposSociedad: any[];
    direcciones: any[];
    /** Si true, la razón social se elige arriba con el select (no input). */
    ocultarRazonSocial?: boolean;
}


export const initialFormState = {
    razon_social: '',
    titulo: '',
    descripcion: '',
    textoDerechosAutor: '',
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


export function perfilToUpdateForm(perfil: Record<string, any>) {
    return {
        razon_social: perfil.razon_social || '',
        titulo: perfil.titulo || '',
        descripcion: perfil.descripcion || '',
        textoDerechosAutor: perfil.textoDerechosAutor || '',
        represeLegaEmpresa: resolveApiEntityId(perfil.represeLegaEmpresa),
        nit_ruc_rtn: perfil.nit_ruc_rtn || '',
        tipo_sociedad: resolveApiEntityId(perfil.tipo_sociedad),
        direccion_empresa: perfil.direccion_empresa || '',
        direccion_empresa_relacion: resolveApiEntityId(perfil.direccion_empresa_relacion),
        movil_corporativo: perfil.movil_corporativo?.toString() || '',
        descripcion_mision_empresa: perfil.descripcion_mision_empresa || '',
        descripcion_vision_empresa: perfil.descripcion_vision_empresa || '',
        fecha_constitucion: normalizeFechaPerfil(perfil.fecha_constitucion),
        camara_comercio: perfil.camara_comercio || '',
        publicar: perfil.publicar === true,
        estado: perfil.estado ?? true,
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
