/**
 * Datos de la página de activación de cuenta: parámetros del enlace, contacto público y animación de entrada.
 */
import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { getGovernedAccountActivationPath } from '@/app/services/governedNavigation';
import { useContactoCorporativoPublico } from '@/app/hooks/branding/useContactoCorporativoPublico';
import {
    describirErrorActivacion,
    resolveRedirectPath,
    tituloBienvenidaActivacion,
} from '@/app/services/acceso/paginaActivacion';

export function useActivacionCuenta() {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const [visible, setVisible] = useState(false);
    const { razonSocial: razonSocialPublica, correoSoporte: correoCorporativoPublico } = useContactoCorporativoPublico();

    const nombre = params.get('nombre') ?? '';
    const error = params.get('error');
    const redirectPath = resolveRedirectPath(params) || getGovernedAccountActivationPath();
    const redirectLabel = String(params.get('redirectLabel') || '').trim();

    useEffect(() => {
        const t = setTimeout(() => setVisible(true), 8000);
        return () => clearTimeout(t);
    }, []);

    return {
        visible,
        correoCorporativoPublico,
        redirectPath,
        textoBoton: redirectLabel || (redirectPath ? 'Continuar' : 'Destino no configurado'),
        tituloBienvenida: tituloBienvenidaActivacion(razonSocialPublica, nombre),
        fallo: error ? describirErrorActivacion(error) : null,
        continuar: () => { if (redirectPath) navigate(redirectPath); },
    };
}
