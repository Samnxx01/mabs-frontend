/**
 * Inicializa y pinta el botón de Google dentro del contenedor devuelto.
 */
import { useEffect, useRef, useState } from 'react';
import { useConfiguracionPublica } from '@/app/hooks/useConfiguracionPublica';
import { loadIdentity } from '@/app/services/acceso/googleIdentity';

/**
 * @param disabled Ignora las credenciales mientras haya otra operación en curso.
 * @param onCredential Recibe la credencial emitida por Google.
 */
export function useBotonGoogle(disabled: boolean, onCredential: (credential: string) => void) {
    const container = useRef<HTMLDivElement>(null);
    const callback = useRef(onCredential);
    const busy = useRef(disabled);
    // Las últimas versiones del callback y del bloqueo se guardan en un efecto (se declara antes que el de Google).
    useEffect(() => {
        callback.current = onCredential;
        busy.current = disabled;
    });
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

    return { container, error, disponible: Boolean(clientId) };
}
