/** Estado y efectos de activacion; no modifica la verificacion realizada por el backend. */
import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { getGovernedAccountActivationPath } from '@/app/services/governedNavigation';
import { fetchPerfilCorporativoPublico } from '@/app/services/perfilCorporativoPublicoService';
import { resolveRedirectPath } from '@/app/services/acceso/activacionCuentaVista';

/** Devuelve URL, identidad corporativa y visibilidad con el tiempo original. */
export function useActivacionCuenta() {
    const [params] = useSearchParams();
    const navigate = useNavigate();
    const [visible, setVisible] = useState(false);
    const [razonSocialPublica, setRazonSocialPublica] = useState('');
    const [correoCorporativoPublico, setCorreoCorporativoPublico] = useState('');

    const nombre = params.get('nombre') ?? '';
    const error = params.get('error'); // 'token-invalido' | 'ya-verificado' | 'servidor' | null
    const redirectPath = resolveRedirectPath(params) || getGovernedAccountActivationPath();
    const redirectLabel = String(params.get('redirectLabel') || '').trim();

    useEffect(() => {
        const t = setTimeout(() => setVisible(true), 8000);
        return () => clearTimeout(t);
    }, []);

    useEffect(() => {
        let active = true;
        void fetchPerfilCorporativoPublico()
            .then((response) => {
                if (!active) return;
                setRazonSocialPublica(String(response?.perfil?.razon_social || '').trim());
                setCorreoCorporativoPublico(
                    String(response?.perfil?.direccion_empresa_relacion?.correo_empresa || '').trim(),
                );
            })
            .catch(() => {
                if (active) setRazonSocialPublica('');
            });
        return () => {
            active = false;
        };
    }, []);

    return { navigate, visible, razonSocialPublica, correoCorporativoPublico, nombre, error, redirectPath, redirectLabel };
}
