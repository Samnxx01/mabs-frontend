/** Estado y coordinación de SobreNosotros; conserva consultas, efectos y acciones vigentes. */
import { useState, useEffect } from 'react';
import { fetchPerfilCorporativoPublico } from '@/app/services/perfilCorporativoPublicoService';
import { fetchSplashLogo, resolveSplashLogoUrl } from '@/app/services/splashLogoService';
interface EmpresaData {
    razon_social: string;
    titulo: string;
    descripcion: string;
    mision: string;
    vision: string;
}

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

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const [perfilResult, logoResult] = await Promise.allSettled([
                    fetchPerfilCorporativoPublico(),
                    fetchSplashLogo(false),
                ]);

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
                    setLogoUrl(null);
                    if (logoResult.status === 'rejected') {
                        console.warn('No se pudo cargar el logo, se usara el icono por defecto.');
                    }
                }
            } catch (error) {
                console.error('Error cargando datos de Sobre Nosotros:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    
    return { empresa, logoUrl, loading };
}
