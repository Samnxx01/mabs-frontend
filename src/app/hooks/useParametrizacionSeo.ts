import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { guardarSeoConfig, obtenerSeoConfigAdmin, type SeoConfig } from '@/app/services/seoConfigService';
import { aTexto, aLista, validarFormularioSeo } from '@/app/utils/seoFormulario';

const mensajeError = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);


/** Coordina carga y guardado SEO; onGuardado se invoca solo tras persistir correctamente. */
export function useParametrizacionSeo(onGuardado?: () => void) {
    const [siteUrl, setSiteUrl] = useState('');
    const [titulo, setTitulo] = useState('');
    const [descripcion, setDescripcion] = useState('');
    const [google, setGoogle] = useState('');
    const [bing, setBing] = useState('');
    const [publicas, setPublicas] = useState('');
    const [bloqueadas, setBloqueadas] = useState('');
    const [indexable, setIndexable] = useState(true);
    const [efectiva, setEfectiva] = useState<SeoConfig | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    // La carga solo ocurre al montar y `loading` nace en true, así que vive entera dentro del efecto.
    useEffect(() => {
      const cargar = async (): Promise<void> => {
        try {
            const res = await obtenerSeoConfigAdmin();
            const c = res.config;
            setSiteUrl(c.siteUrl);
            setTitulo(c.seoTitle ?? '');
            setDescripcion(c.seoDescription ?? '');
            setGoogle(c.googleVerification);
            setBing(c.bingVerification);
            setPublicas(aTexto(c.publicPaths));
            setBloqueadas(aTexto(c.disallowPaths));
            setIndexable(c.indexable);
            setEfectiva(res.efectiva ?? null);
        } catch (e) {
            toast.error(mensajeError(e, 'No se pudo cargar la configuración SEO.'));
        } finally {
            setLoading(false);
        }
      };
      void cargar();
    }, []);

    const guardar = async () => {
        setSaving(true);
        try {
            const res = await guardarSeoConfig({
                siteUrl,
                seoTitle: titulo,
                seoDescription: descripcion,
                googleVerification: google,
                bingVerification: bing,
                publicPaths: aLista(publicas),
                disallowPaths: aLista(bloqueadas),
                indexable,
            });
            toast.success(res?.msg || 'Configuración SEO guardada.');
            onGuardado?.();
        } catch (e) {
            toast.error(mensajeError(e, 'No se pudo guardar la configuración SEO.'));
        } finally {
            setSaving(false);
        }
    };

    const validacion = validarFormularioSeo({ siteUrl, titulo, descripcion, google, bing, publicas, bloqueadas });
    return {
        siteUrl, setSiteUrl, titulo, setTitulo, descripcion, setDescripcion, google, setGoogle,
        bing, setBing, publicas, setPublicas, bloqueadas, setBloqueadas, indexable, setIndexable,
        efectiva, loading, saving, guardar, ...validacion,
    };
}
