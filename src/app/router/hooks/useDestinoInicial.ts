import { useEffect, useState } from 'react';
import { getPrivateHomeRoute, readCachedPrivateHomeRoute } from '@/app/services/routeService';
import { getGovernedPublicHomePath } from '@/app/services/governedNavigation';

/** Destino de la raíz "/": sin sesión, el inicio público; con sesión, el inicio privado. null mientras se resuelve. */
export function useDestinoInicial(user: any): string | null {
    const [targetPath, setTargetPath] = useState<string | null>(user ? null : getGovernedPublicHomePath());

    useEffect(() => {
        if (!user) {
            setTargetPath(getGovernedPublicHomePath());
            return;
        }

        let active = true;
        const resolveTarget = async (): Promise<void> => {
            try {
                const nextPath = await getPrivateHomeRoute();
                if (!active) return;
                setTargetPath(nextPath?.trim() || readCachedPrivateHomeRoute() || getGovernedPublicHomePath());
            } catch {
                if (!active) return;
                setTargetPath(readCachedPrivateHomeRoute() || getGovernedPublicHomePath());
            }
        };

        void resolveTarget();
        return () => { active = false; };
    }, [user]);

    return targetPath;
}
