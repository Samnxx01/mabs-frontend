/** Datos del perfil corporativo público que usa la pantalla de contacto. */
export interface PerfilContacto {
    razon_social?: string;
    movil_corporativo?: number;
    direccion_empresa?: string;
    url_mapa?: string;
    regisUsuario?: {
        correo?: string;
    };
    direccion_empresa_relacion?: {
        telefono_empresa?: string;
        correo_empresa?: string;
        horario_atencion?: string;
        ciudad?: {
            nombre_ciudad?: string;
        };
        departamento_estado?: {
            nombre_Dapartamento?: string;
            nombre_Departamento?: string;
        };
        prefijo?: {
            prefijoTelefonicoPais?: string;
        };
    };
}

/** Información de contacto lista para pintar. */
export interface ContactInfo {
    phone: string;
    email: string;
    address: string;
    mapUrl: string;
}

/** URL del mapa embebido para la dirección dada; cadena vacía si no hay dirección. */
export const buildGoogleMapsEmbedUrl = (address: string): string => {
    const query = address.trim();
    return query ? `https://www.google.com/maps?q=${encodeURIComponent(query)}&output=embed` : '';
};

/** Dirección, ciudad y departamento unidos por comas. */
export const buildAddressLabel = (perfil: PerfilContacto): string => {
    const ciudad = perfil.direccion_empresa_relacion?.ciudad?.nombre_ciudad?.trim();
    const departamentoEstado = perfil.direccion_empresa_relacion?.departamento_estado;
    const departamento = (
        departamentoEstado?.nombre_Dapartamento || departamentoEstado?.nombre_Departamento
    )?.trim();
    const direccion = perfil.direccion_empresa?.trim();

    return [direccion, ciudad, departamento].filter(Boolean).join(', ');
};

/** Teléfono corporativo (o móvil) con su prefijo; cadena vacía si no hay número. */
export const buildPhoneLabel = (perfil: PerfilContacto): string => {
    const prefijo = perfil.direccion_empresa_relacion?.prefijo?.prefijoTelefonicoPais?.trim() || '';
    const telefono =
        perfil.direccion_empresa_relacion?.telefono_empresa?.trim() ||
        (perfil.movil_corporativo ? String(perfil.movil_corporativo) : '');

    return telefono ? `${prefijo} ${telefono}`.trim() : '';
};

/** Correo de la empresa o, en su defecto, el del usuario que registró el perfil. */
export const buildEmailLabel = (perfil: PerfilContacto): string => {
    return (
        perfil.direccion_empresa_relacion?.correo_empresa?.trim() ||
        perfil.regisUsuario?.correo?.trim() ||
        ''
    );
};
