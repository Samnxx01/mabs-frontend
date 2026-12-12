import { useEffect, useState } from 'react';
import { useVersionContenidoPublico } from '@/app/hooks/branding/useVersionContenidoPublico';
import { fetchPerfilCorporativoPublico } from '@/app/services/perfilCorporativoPublicoService';
import { fetchSplashLogo, resolveSplashLogoUrl } from '@/app/services/splashLogoService';

/** Textos del perfil corporativo que muestra «Sobre nosotros». */
export interface EmpresaData {
    razon_social: string;
    titulo: string;
    descripcion: string;
    mision: string;
    vision: string;
}

/**
 * Estado de «Sobre nosotros»: perfil corporativo y logo públicos, recargados en silencio cuando
 * el admin los modifica.
 * @returns `empresa`, `logoUrl` y `loading` (solo la primera carga).
 */
export function useSobreNosotros() {
    // Sin valores de respaldo: solo se muestra lo que viene del perfil corporativo.
    const [empresa, setEmpresa] = useState<EmpresaData>({
        razon_social: '',
        titulo: '',
        descripcion: '',
        mision: '',
        vision: '',
    });
    const [logoUrl, setLogoUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(true);
    const versionPerfil = useVersionContenidoPublico('perfil-corporativo');
    const versionLogo = useVersionContenidoPublico('logos-corporativos');

    useEffect(() => {
        let activo = true;
        const fetchData = async () => {
            try {
                const [perfilResult, logoResult] = await Promise.allSettled([
                    fetchPerfilCorporativoPublico(),
                    fetchSplashLogo(false),
                ]);
                if (!activo) return;

                if (perfilResult.status === 'fulfilled' && perfilResult.value?.ok && perfilResult.value?.perfil) {
                    const p = perfilResult.value.perfil;
                    setEmpresa({
                        razon_social: p.razon_social || '',
                        titulo: p.titulo || '',
                        descripcion: p.descripcion || '',
                        mision: p.descripcion_mision_empresa || '',
                        vision: p.descripcion_vision_empresa || '',
                    });
                } else if (perfilResult.status === 'rejected') {
                    console.warn('No se pudo cargar el perfil corporativo publico.');
                }

                if (logoResult.status === 'fulfilled') {
                    setLogoUrl(resolveSplashLogoUrl(logoResult.value?.logo));
                } else {
                    // En una recarga fallida se conserva el logo que ya se ve.
                    if (versionPerfil === 0 && versionLogo === 0) setLogoUrl(null);
                    console.warn('No se pudo cargar el logo, se usara el icono por defecto.');
                }
            } catch (error) {
                console.error('Error cargando datos de Sobre Nosotros:', error);
            } finally {
                if (activo) setLoading(false);
            }
        };

        void fetchData();
        return () => { activo = false; };
    }, [versionPerfil, versionLogo]);

    return { empresa, logoUrl, loading };
}
