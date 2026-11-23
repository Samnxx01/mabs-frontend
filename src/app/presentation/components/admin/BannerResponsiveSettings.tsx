import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import type { PublicidadForm } from './publicidadFormTypes';
import BannerLivePreview, { type BannerPreviewForm } from './BannerLivePreview';

export type BannerVisualForm = Pick<PublicidadForm, 'imagenModo' | 'ajusteImagen' | 'bannerResponsive'>;
type Props = { form: BannerVisualForm & BannerPreviewForm; archivo?: File; imagenActual?: string; onChange: (cambios: Partial<BannerVisualForm>) => void };

export default function BannerResponsiveSettings({ form, archivo, imagenActual, onChange }: Props) {
  const config = form.bannerResponsive || {};
  const cambiarMedida = (dispositivo: 'movil' | 'escritorio', campo: 'ancho' | 'alto', valor: string) => {
    onChange({ bannerResponsive: { ...config, [dispositivo]: { ...config[dispositivo], [campo]: valor === '' ? undefined : Number(valor) } } });
  };
  return <div className="space-y-4 rounded-lg border p-4">
    <div className="space-y-2">
      <Label htmlFor="banner-presentacion">Contenido del banner</Label>
      <Select value={form.imagenModo || 'LATERAL'} onValueChange={valor => onChange({ imagenModo: valor as PublicidadForm['imagenModo'] })}>
        <SelectTrigger id="banner-presentacion"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="LATERAL">Imagen lateral y textos</SelectItem>
          <SelectItem value="FONDO">Imagen en todo el banner</SelectItem>
          <SelectItem value="TEXTO">Solo textos y botón</SelectItem>
        </SelectContent>
      </Select>
    </div>
    <BannerLivePreview form={form} archivo={archivo} imagenActual={imagenActual} />
    {form.imagenModo === 'FONDO' ? <div className="flex items-center justify-between gap-3">
      <Label htmlFor="banner-mostrar-textos">Conservar título, descripción y etiqueta sobre la imagen</Label>
      <Switch id="banner-mostrar-textos" checked={config.mostrarTextos === true}
        onCheckedChange={mostrarTextos => onChange({ bannerResponsive: { ...config, mostrarTextos } })} />
    </div> : null}
    {form.imagenModo !== 'TEXTO' ? <div className="space-y-2">
      <Label htmlFor="banner-ajuste">Ajuste de la imagen</Label>
      <Select value={form.ajusteImagen || 'COVER'} onValueChange={valor => onChange({ ajusteImagen: valor as 'COVER' | 'CONTAIN' })}>
        <SelectTrigger id="banner-ajuste"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="COVER">Llenar el espacio (puede recortar bordes)</SelectItem>
          <SelectItem value="CONTAIN">Mostrar la imagen completa (puede dejar franjas)</SelectItem>
        </SelectContent>
      </Select>
    </div> : null}
    <div className="grid gap-4 sm:grid-cols-2">
      {(['movil', 'escritorio'] as const).map(dispositivo => <fieldset key={dispositivo} className="min-w-0 space-y-3 rounded-md border p-3">
        <legend className="px-1 text-sm font-medium">{dispositivo === 'movil' ? 'Móvil' : 'PC y tablet (desde 768 px)'}</legend>
        <div className="space-y-1">
          <Label htmlFor={`banner-${dispositivo}-ancho`}>Ancho (%)</Label>
          <Input id={`banner-${dispositivo}-ancho`} type="number" min={10} max={100} step={1}
            value={config[dispositivo]?.ancho ?? ''} placeholder="Automático"
            onChange={event => cambiarMedida(dispositivo, 'ancho', event.target.value)} />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`banner-${dispositivo}-alto`}>Alto mínimo (px)</Label>
          <Input id={`banner-${dispositivo}-alto`} type="number" min={120} max={1600} step={1}
            value={config[dispositivo]?.alto ?? ''} placeholder={dispositivo === 'movil' ? 'Automático (260 con imagen completa)' : 'Automático (300 con imagen completa)'}
            onChange={event => cambiarMedida(dispositivo, 'alto', event.target.value)} />
        </div>
      </fieldset>)}
    </div>
    <p className="text-xs text-muted-foreground">El ancho se adapta al espacio disponible. El banner crece si los textos necesitan más espacio. Deja las medidas vacías para usar el tamaño automático. El botón conserva su acción y token.</p>
    <Button type="button" variant="outline" size="sm" onClick={() => onChange({ bannerResponsive: { mostrarTextos: config.mostrarTextos } })}>Restablecer medidas automáticas</Button>
  </div>;
}
