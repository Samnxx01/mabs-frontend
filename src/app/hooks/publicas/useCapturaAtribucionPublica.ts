import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { capturePublicAttributionFromSearch } from '@/app/services/publicAttributionParams';
import { useAttributionLinkResolver } from '@/app/hooks/useAttributionLinkResolver';

/** Resuelve el enlace de atribución y guarda sus parámetros cada vez que cambia la consulta de la URL. */
export function useCapturaAtribucionPublica(): void {
    const location = useLocation();
    useAttributionLinkResolver();
    useEffect(() => {
        capturePublicAttributionFromSearch(location.search);
    }, [location.search]);
}
