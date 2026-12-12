import { useEffect, useState } from 'react';
import { useVersionContenidoPublico } from '@/app/hooks/branding/useVersionContenidoPublico';
import { fetchPerfilCorporativoPublico } from '@/app/services/perfilCorporativoPublicoService';
import {
    buildAddressLabel,
    buildEmailLabel,
    buildGoogleMapsEmbedUrl,
    buildPhoneLabel,
    type ContactInfo,
    type PerfilContacto,
} from '@/app/utils/contactoCorporativo';

/**
 * Estado de la pantalla de contacto: datos del perfil corporativo público, recargados en silencio
 * cuando el admin los modifica.
 * @returns `info` (teléfono, correo, dirección y mapa) y `loading` (solo la primera carga).
 */
export function useContacto() {
    // Sin valores de respaldo: solo se muestra lo que viene del perfil corporativo.
    const [info, setInfo] = useState<ContactInfo>({ phone: '', email: '', address: '', mapUrl: '' });
    const [loading, setLoading] = useState<boolean>(true);
    const version = useVersionContenidoPublico('perfil-corporativo');

    useEffect(() => {
        let activo = true;
        const fetchContactInfo = async () => {
            try {
                const res = await fetchPerfilCorporativoPublico();

                if (activo && res?.ok && res.perfil) {
                    const perfil = res.perfil as PerfilContacto;
                    const address = buildAddressLabel(perfil);

                    setInfo({
                        phone: buildPhoneLabel(perfil),
                        email: buildEmailLabel(perfil),
                        address,
                        mapUrl: buildGoogleMapsEmbedUrl(address),
                    });
                }
            } catch (error) {
                console.error('No se pudo cargar la información de contacto:', error);
            } finally {
                if (activo) setLoading(false);
            }
        };

        void fetchContactInfo();
        return () => { activo = false; };
    }, [version]);

    return { info, loading };
}
