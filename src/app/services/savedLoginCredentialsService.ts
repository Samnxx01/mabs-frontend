const STORAGE_KEY = 'mabs.login.savedEmail.v1';
const LEGACY_CREDENTIALS_KEY = 'mabs.login.savedCredentials.v1';

export interface SavedLoginCredentials {
    correo: string;
}

export const readSavedLoginCredentials = (): SavedLoginCredentials | null => {
    if (typeof window === 'undefined') return null;

    try {
        // Migra instalaciones anteriores eliminando la contraseña que se guardaba en localStorage.
        window.localStorage.removeItem(LEGACY_CREDENTIALS_KEY);
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;

        const parsed = JSON.parse(raw) as { correo?: string };
        const correo = String(parsed.correo || '').trim().toLowerCase();

        if (!correo) return null;
        return { correo };
    } catch {
        return null;
    }
};

export const persistSavedLoginCredentials = (correo: string): void => {
    if (typeof window === 'undefined') return;

    try {
        window.localStorage.removeItem(LEGACY_CREDENTIALS_KEY);
        window.localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify({ correo: correo.trim().toLowerCase() })
        );
    } catch {
        // Ignorar errores de storage para no bloquear el login.
    }
};

export const clearSavedLoginCredentials = (): void => {
    if (typeof window === 'undefined') return;

    try {
        window.localStorage.removeItem(STORAGE_KEY);
        window.localStorage.removeItem(LEGACY_CREDENTIALS_KEY);
    } catch {
        // Ignorar errores de storage.
    }
};
