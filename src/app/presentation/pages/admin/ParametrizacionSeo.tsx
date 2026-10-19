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

const MAX_TITULO = 70;
const MAX_DESCRIPCION = 200;
const MAX_RUTAS = 50;
const RUTA_VALIDA = /^\/[^\s<>"']{0,199}$/;
const CODIGO_VALIDO = /^[A-Za-z0-9_-]{0,200}$/;

const dominioValido = (valor: string): boolean => {
    if (!valor.trim()) return true;
    try { return ['http:', 'https:'].includes(new URL(valor.trim()).protocol); } catch { return false; }
};

/** Contador de caracteres: verde dentro del rango ideal, ámbar si Google lo cortaría o queda corto, rojo en el límite. */
function Contador({ largo, max, idealMin, idealMax }: { largo: number; max: number; idealMin: number; idealMax: number }) {
    const color = largo >= max
        ? 'text-destructive'
        : largo === 0 ? 'text-muted-foreground'
            : largo >= idealMin && largo <= idealMax ? 'text-green-600' : 'text-amber-600';
    const estado = largo === 0 ? ''
        : largo > idealMax ? ' · Google podría cortarlo'
            : largo < idealMin ? ' · algo corto' : ' · ideal';
    return <span className={`font-medium ${color}`}>{largo}/{max} caracteres{estado}</span>;
}

/** Lista de reglas visibles bajo un campo. */
function Reglas({ items }: { items: string[] }) {
    return (
        <ul className="list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">
            {items.map((r) => <li key={r}>{r}</li>)}
        </ul>
    );
}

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

    const listaPublicas = aLista(publicas);
    const listaBloqueadas = aLista(bloqueadas);
    const rutasMalas = [...listaPublicas, ...listaBloqueadas].filter((r) => !RUTA_VALIDA.test(r));
    const errores: string[] = [];
    if (!dominioValido(siteUrl)) errores.push('El dominio debe iniciar con http:// o https://.');
    if (!CODIGO_VALIDO.test(google.trim())) errores.push('El código de Google solo admite letras, números, guion y guion bajo (sin "google-site-verification=").');
    if (!CODIGO_VALIDO.test(bing.trim())) errores.push('El código de Bing solo admite letras, números, guion y guion bajo.');
    if (titulo.length > MAX_TITULO) errores.push(`El título supera ${MAX_TITULO} caracteres.`);
    if (descripcion.length > MAX_DESCRIPCION) errores.push(`La meta descripción supera ${MAX_DESCRIPCION} caracteres.`);
    if (listaPublicas.length > MAX_RUTAS) errores.push(`Máximo ${MAX_RUTAS} páginas en el sitemap.`);
    if (listaBloqueadas.length > MAX_RUTAS) errores.push(`Máximo ${MAX_RUTAS} rutas bloqueadas.`);
    if (rutasMalas.length) errores.push(`Rutas no válidas (deben iniciar con "/" y no tener espacios): ${rutasMalas.slice(0, 3).join(', ')}`);
    const descripcionTruncada = /[,;:]$/.test(descripcion.trim());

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
                <Reglas items={[
                    'Debe iniciar con https:// (o http://), sin ruta al final. Ej: https://mabsbygabs.com',
                    'Con ruta se recorta al dominio. Se usa en sitemap, robots y canonical.',
                    ...(!siteUrl && efectiva?.siteUrl ? [`Vacío: se usa ${efectiva.siteUrl} (del servidor).`] : []),
                ]} />
            </div>

            <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="seo-titulo" className="text-xs text-muted-foreground">Título SEO (lo que Google muestra como título)</Label>
                    <span className="text-xs"><Contador largo={titulo.length} max={MAX_TITULO} idealMin={30} idealMax={60} /></span>
                </div>
                <Input id="seo-titulo" maxLength={MAX_TITULO} placeholder="Mabs By Gabs | Tienda Online de Belleza y Maquillaje" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
                <Reglas items={[
                    `Máximo ${MAX_TITULO} caracteres. Ideal: de 30 a 60; Google corta lo que pase de ~60.`,
                    'Una sola línea, sin saltos. Ponga primero el nombre de la marca y luego qué ofrece.',
                    'Vacío: se usa la razón social del perfil corporativo.',
                ]} />
            </div>

            <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="seo-descripcion" className="text-xs text-muted-foreground">Meta descripción (texto bajo el título en Google)</Label>
                    <span className="text-xs"><Contador largo={descripcion.length} max={MAX_DESCRIPCION} idealMin={120} idealMax={160} /></span>
                </div>
                <Textarea id="seo-descripcion" rows={3} maxLength={MAX_DESCRIPCION} placeholder="Descubre productos de belleza, maquillaje y cuidado personal en Mabs By Gabs…" value={descripcion} onChange={(e) => setDescripcion(e.target.value)} />
                {descripcionTruncada && (
                    <p className="text-xs font-medium text-amber-600">Termina en coma o signo suelto: parece una frase cortada. Cierre la idea con punto.</p>
                )}
                <Reglas items={[
                    `Máximo ${MAX_DESCRIPCION} caracteres. Ideal: de 120 a 160; Google corta lo que pase de ~160.`,
                    'Una sola línea (los saltos se convierten en espacios). Describa qué vende y por qué comprar.',
                    'Vacío: se usa la descripción del perfil corporativo.',
                ]} />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                    <Label htmlFor="seo-google" className="text-xs text-muted-foreground">Código de verificación de Google</Label>
                    <Input id="seo-google" maxLength={200} placeholder="Código de Search Console" value={google} onChange={(e) => setGoogle(e.target.value)} />
                    <Reglas items={[
                        'Solo letras, números, guion y guion bajo (máx. 200).',
                        'Solo el código de la etiqueta HTML. Si verificó por DNS, déjelo vacío.',
                    ]} />
                </div>
                <div className="space-y-1">
                    <Label htmlFor="seo-bing" className="text-xs text-muted-foreground">Código de verificación de Bing</Label>
                    <Input id="seo-bing" maxLength={200} placeholder="Código de Bing Webmaster" value={bing} onChange={(e) => setBing(e.target.value)} />
                    <Reglas items={['Solo letras, números, guion y guion bajo (máx. 200).', 'Vacío si no usa Bing.']} />
                </div>
            </div>

            <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="seo-publicas" className="text-xs text-muted-foreground">Páginas para el sitemap (una por línea)</Label>
                    <span className={`text-xs font-medium ${listaPublicas.length > MAX_RUTAS ? 'text-destructive' : 'text-muted-foreground'}`}>{listaPublicas.length}/{MAX_RUTAS} páginas</span>
                </div>
                <Textarea id="seo-publicas" rows={4} placeholder={'/public/render/home\n/sobre-nosotros'} value={publicas} onChange={(e) => setPublicas(e.target.value)} />
                <Reglas items={[
                    `Cada ruta inicia con "/", sin espacios ni dominio (máx. 200 caracteres y ${MAX_RUTAS} rutas).`,
                    'Solo páginas públicas. No ponga rutas privadas ni las que bloquea abajo.',
                    'Vacío: se usan las páginas por defecto.',
                ]} />
            </div>

            <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="seo-bloqueadas" className="text-xs text-muted-foreground">Rutas que NO deben indexarse (una por línea)</Label>
                    <span className={`text-xs font-medium ${listaBloqueadas.length > MAX_RUTAS ? 'text-destructive' : 'text-muted-foreground'}`}>{listaBloqueadas.length}/{MAX_RUTAS} rutas</span>
                </div>
                <Textarea id="seo-bloqueadas" rows={4} placeholder={'/admin\n/checkout'} value={bloqueadas} onChange={(e) => setBloqueadas(e.target.value)} />
                <Reglas items={[
                    'Mismo formato: inicia con "/". Bloquea esa ruta y todo lo que cuelga de ella (/admin bloquea /admin/usuarios).',
                    'Se aplica a robots.txt y a la etiqueta noindex de cada página.',
                    'Vacío: se usan /admin, /api, /perfil, /carrito, /checkout y similares.',
                ]} />
            </div>

            {errores.length > 0 && (
                <div className="space-y-1 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive" role="alert">
                    <p className="font-semibold">Corrija antes de guardar:</p>
                    <ul className="list-disc pl-4">{errores.map((e) => <li key={e}>{e}</li>)}</ul>
                </div>
            )}

            <div className="flex justify-end">
                <Button type="button" onClick={() => void guardar()} disabled={saving || errores.length > 0}>
                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Guardar SEO
                </Button>
            </div>
        </div>
    );
}
