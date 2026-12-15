/** Efecto del boton Google; la vista conserva unicamente el contenedor visual. */
import { useEffect, useRef, useState } from 'react';
import { useConfiguracionPublica } from '@/app/hooks/useConfiguracionPublica';
import { loadIdentity } from '@/app/services/acceso/googleIdentityService';

/** Conserva referencias al callback/ocupacion y desactiva efectos al desmontar. */
export function useGoogleSignInButton(disabled: boolean, onCredential: (credential: string) => void) {
    const container = useRef<HTMLDivElement>(null);
    const callback = useRef(onCredential);
    const busy = useRef(disabled);
    callback.current = onCredential;
    busy.current = disabled;
    const [error, setError] = useState('');
    const { googleClientId: clientId } = useConfiguracionPublica();
    useEffect(() => {
        if (!clientId) {
            return;
        }
        let active = true;
        loadIdentity().then((identity) => {
            if (!active || !container.current) return;
            identity.initialize({
                client_id: clientId,
                callback: ({ credential }) => {
                    if (active && !busy.current && credential) callback.current(credential);
                },
            });
            container.current.replaceChildren();
            identity.renderButton(container.current, {
                type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', locale: 'es',
            });
        }).catch(() => {
            if (active) setError('No se pudo cargar el acceso con Google. Recarga la pagina para reintentar.');
        });
        return () => { active = false; };
    }, [clientId]);
    return { container, error, clientId };
}
