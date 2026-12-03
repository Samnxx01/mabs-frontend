/** Mezcla del perfil de cliente en el usuario de la sesión, sacada de AuthProvider (§ Componentes sin lógica). */
import type { User } from '@/types/common';

export interface SessionClientProfile {
    _id?: unknown;
    iud?: unknown;
    nombre_cliente?: unknown;
    nombre?: unknown;
    apellido?: unknown;
    documentoIntentidad?: unknown;
    cc?: unknown;
    telefono?: unknown;
}

const textValue = (value: unknown): string => String(value ?? '').trim();

/** Devuelve el usuario con los datos del perfil; un dato vacío del perfil conserva el que ya tenía. */
export const mergeClientProfileIntoUser = (currentUser: User, profile: SessionClientProfile): User => {
    const nombre = textValue(profile.nombre_cliente || profile.nombre);
    const apellido = textValue(profile.apellido);
    const nombreCompleto = [nombre, apellido].filter(Boolean).join(' ');
    const perfilId = textValue(profile.iud || profile._id);
    const documento = textValue(profile.documentoIntentidad || profile.cc);
    const telefono = textValue(profile.telefono);

    return {
        ...currentUser,
        nombre: nombre || currentUser.nombre,
        apellido: apellido || currentUser.apellido,
        telefono: telefono || currentUser.telefono,
        perfil: {
            ...(currentUser.perfil || {}),
            id: perfilId || currentUser.perfil?.id || null,
            tipo: currentUser.perfil?.tipo || 'CLIENTE',
            nombre: nombre || currentUser.perfil?.nombre || null,
            nombre_cliente: nombre || currentUser.perfil?.nombre_cliente || null,
            apellido: apellido || currentUser.perfil?.apellido || null,
            nombreCompleto: nombreCompleto || currentUser.perfil?.nombreCompleto || null,
            cc: documento || currentUser.perfil?.cc || null,
            telefono: telefono || currentUser.perfil?.telefono || null,
        },
    };
};
