/** Modelo de Contacto: estado, efectos y acciones extraidos sin alterar el flujo. */
import { useState, useEffect } from 'react';
import { fetchPerfilCorporativoPublico } from '@/app/services/perfilCorporativoPublicoService';
import { buildGoogleMapsEmbedUrl, buildAddressLabel, buildPhoneLabel, buildEmailLabel } from '@/app/services/contenido-publico/contenidoPublicoVista';
import type { ContactInfo, PerfilData } from '@/app/types/contenido-publico/contenidoPublico';

export function useContactoPublico() {
    // Sin valores de respaldo: solo se muestra lo que viene del perfil corporativo.
    const [info, setInfo] = useState<ContactInfo>({ phone: '', email: '', address: '', mapUrl: '' });

    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        const fetchContactInfo = async () => {
            setLoading(true);
            try {
                const res = await fetchPerfilCorporativoPublico();

                if (res?.ok && res.perfil) {
                    const perfil = res.perfil as PerfilData;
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
                setLoading(false);
            }
        };

        fetchContactInfo();
    }, []);


    return { info, loading };
}
