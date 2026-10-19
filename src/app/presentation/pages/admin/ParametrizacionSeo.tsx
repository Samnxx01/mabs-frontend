import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { guardarSeoConfig, obtenerSeoConfigAdmin, type SeoConfig } from '@/app/services/seoConfigService';

const mensajeError = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

const aTexto = (rutas: string[]) => rutas.join('\n');
const aLista = (texto: string) => texto.split(/[\n,]/).map((r) => r.trim()).filter(Boolean);

interface ParametrizacionSeoProps {
    /** Se invoca tras guardar correctamente (p. ej. para cerrar el modal contenedor). */
    onGuardado?: () => void;
}

/** Parametriza SEO: dominio, verificación de buscadores, rutas del sitemap y rutas bloqueadas. */
export default function ParametrizacionSeo({ onGuardado }: ParametrizacionSeoProps) {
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

    const cargar = useCallback(async () => {
        setLoading(true);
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
    }, []);

    useEffect(() => { void cargar(); }, [cargar]);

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

    if (loading) {
        return <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin" /></div>;
    }

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 rounded-md border p-3">
                <div>
                    <Label htmlFor="seo-indexable" className="font-medium">Permitir que los buscadores indexen el sitio</Label>
                    <p className="text-xs text-muted-foreground">Apagado bloquea todo el sitio (útil en pruebas).</p>
                </div>
                <Switch id="seo-indexable" checked={indexable} onCheckedChange={setIndexable} />
            </div>

            <div className="space-y-1">
                <Label htmlFor="seo-site" className="text-xs text-muted-foreground">Dominio público</Label>
                <Input id="seo-site" type="url" maxLength={300} placeholder="https://su-dominio.com" value={siteUrl} onChange={(e) => setSiteUrl(e.target.value)} />
                {!siteUrl && efectiva?.siteUrl && (
                    <p className="text-xs text-muted-foreground">Vacío: se usa {efectiva.siteUrl} (del servidor).</p>
                )}
            </div>

            <div className="space-y-1">
                <Label htmlFor="seo-titulo" className="text-xs text-muted-foreground">Título SEO (lo que Google muestra como título)</Label>
                <Input id="seo-titulo" maxLength={70} placeholder="Mabs By Gabs | Tienda Online de Belleza y Maquillaje" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
                <p className="text-xs text-muted-foreground">
                    {titulo.length}/70. Ideal: hasta 60 caracteres. Vacío: se usa la razón social del perfil corporativo.
                </p>
            </div>

            <div className="space-y-1">
                <Label htmlFor="seo-descripcion" className="text-xs text-muted-foreground">Meta descripción (texto bajo el título en Google)</Label>
                <Textarea id="seo-descripcion" rows={3} maxLength={200} placeholder="Descubre productos de belleza, maquillaje y cuidado personal en Mabs By Gabs…" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
                <p className="text-xs text-muted-foreground">
                    {descripcion.length}/200. Ideal: de 120 a 160 caracteres. Vacío: se usa la descripción del perfil corporativo.
                </p>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                    <Label htmlFor="seo-google" className="text-xs text-muted-foreground">Código de verificación de Google</Label>
                    <Input id="seo-google" maxLength={200} placeholder="Código de Search Console" value={google} onChange={(e) => setGoogle(e.target.value)} />
                </div>
                <div className="space-y-1">
                    <Label htmlFor="seo-bing" className="text-xs text-muted-foreground">Código de verificación de Bing</Label>
                    <Input id="seo-bing" maxLength={200} placeholder="Código de Bing Webmaster" value={bing} onChange={(e) => setBing(e.target.value)} />
                </div>
            </div>

            <div className="space-y-1">
                <Label htmlFor="seo-publicas" className="text-xs text-muted-foreground">Páginas para el sitemap (una por línea)</Label>
                <Textarea id="seo-publicas" rows={4} placeholder={'/public/render/home\n/sobre-nosotros'} value={publicas} onChange={(e) => setPublicas(e.target.value)} />
                <p className="text-xs text-muted-foreground">Vacío: se usan las páginas por defecto.</p>
            </div>

            <div className="space-y-1">
                <Label htmlFor="seo-bloqueadas" className="text-xs text-muted-foreground">Rutas que NO deben indexarse (una por línea)</Label>
                <Textarea id="seo-bloqueadas" rows={4} placeholder={'/admin\n/checkout'} value={bloqueadas} onChange={(e) => setBloqueadas(e.target.value)} />
                <p className="text-xs text-muted-foreground">Vacío: se usan /admin, /api, /perfil, /carrito, /checkout y similares.</p>
            </div>

            <div className="flex justify-end">
                <Button type="button" onClick={() => void guardar()} disabled={saving}>
                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Guardar SEO
                </Button>
            </div>
        </div>
    );
}
