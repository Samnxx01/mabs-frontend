import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ModeloNegocioContenido } from '@/app/services/modeloNegocioService';
import { urlReproductorYoutube } from '@/app/utils/youtube';
import CampoImagenBanner from './CampoImagenBanner';
import CampoVistaBanner from './CampoVistaBanner';
import { BANNER_RESPALDO } from '@/app/presentation/pages/modelo-negocio/components/ModeloNegocioVista';

const MAX_PARRAFOS = 12;
const MAX_PASOS = 20;

/** Mueve un elemento de la lista una posición arriba (-1) o abajo (+1). */
const mover = <T,>(lista: T[], index: number, delta: -1 | 1): T[] => {
    const destino = index + delta;
    if (destino < 0 || destino >= lista.length) return lista;
    const copia = [...lista];
    [copia[index], copia[destino]] = [copia[destino], copia[index]];
    return copia;
};

const Seccion = ({ titulo, children }: { titulo: string; children: React.ReactNode }) => (
    <div className="space-y-3 rounded-lg border p-4">
        <p className="text-sm font-semibold">{titulo}</p>
        {children}
    </div>
);

const Campo = ({ label, children }: { label: string; children: React.ReactNode }) => (
    <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">{label}</Label>
        {children}
    </div>
);

interface ModeloNegocioFormularioProps {
    data: ModeloNegocioContenido;
    onChange: (data: ModeloNegocioContenido) => void;
}

/** Formulario controlado del contenido de /modelo-negocio (sin lógica de red). */
export default function ModeloNegocioFormulario({ data, onChange }: ModeloNegocioFormularioProps) {
    const actualizar = (fn: (d: ModeloNegocioContenido) => ModeloNegocioContenido) => onChange(fn(data));

    const { hero, resumen, flujo } = data;
    const banner = data.banner ?? { badge: '', titulo: '', descripcion: '', textoBoton: '', imagen: '' };
    const cambiarBanner = (cambios: Partial<typeof banner>) => actualizar((d) => ({ ...d, banner: { ...banner, ...cambios } }));

    return (
        <div className="space-y-4">
            <Seccion titulo="Encabezado (Hero)">
                <div className="grid gap-3 sm:grid-cols-2">
                    <Campo label="Etiqueta (badge)">
                        <Input value={hero.badge} maxLength={80}
                            onChange={(e) => actualizar((d) => ({ ...d, hero: { ...d.hero, badge: e.target.value } }))} />
                    </Campo>
                    <span className="hidden sm:block" />
                    <Campo label="Título — línea 1">
                        <Input value={hero.tituloLinea1} maxLength={150}
                            onChange={(e) => actualizar((d) => ({ ...d, hero: { ...d.hero, tituloLinea1: e.target.value } }))} />
                    </Campo>
                    <Campo label="Título — línea 2 (resaltada)">
                        <Input value={hero.tituloLinea2} maxLength={150}
                            onChange={(e) => actualizar((d) => ({ ...d, hero: { ...d.hero, tituloLinea2: e.target.value } }))} />
                    </Campo>
                </div>
                <Campo label="Subtítulo">
                    <Textarea rows={2} value={hero.subtitulo}
                        onChange={(e) => actualizar((d) => ({ ...d, hero: { ...d.hero, subtitulo: e.target.value } }))} />
                </Campo>
                <Campo label="Video de YouTube (URL)">
                    <Input type="url" value={hero.videoUrl ?? ''} maxLength={300} placeholder="https://www.youtube.com/watch?v=…"
                        onChange={(e) => actualizar((d) => ({ ...d, hero: { ...d.hero, videoUrl: e.target.value } }))} />
                </Campo>
                {hero.videoUrl?.trim() && !urlReproductorYoutube(hero.videoUrl) ? (
                    <p className="text-xs text-destructive">No parece un enlace de video de YouTube.</p>
                ) : null}
            </Seccion>

            <Seccion titulo="Resumen ejecutivo">
                <Campo label="Título">
                    <Input value={resumen.titulo} maxLength={150}
                        onChange={(e) => actualizar((d) => ({ ...d, resumen: { ...d.resumen, titulo: e.target.value } }))} />
                </Campo>
                <p className="text-xs text-muted-foreground">Usa **texto** para resaltar en negrita dentro de un párrafo.</p>
                {resumen.parrafos.map((p, i) => (
                    <div key={i} className="flex items-start gap-2">
                        <Textarea rows={3} value={p.texto} className="flex-1"
                            onChange={(e) => actualizar((d) => ({
                                ...d,
                                resumen: { ...d.resumen, parrafos: d.resumen.parrafos.map((x, j) => (j === i ? { texto: e.target.value } : x)) },
                            }))} />
                        <div className="flex flex-col gap-1">
                            <Button type="button" size="icon" variant="outline" disabled={i === 0} aria-label="Subir párrafo"
                                onClick={() => actualizar((d) => ({ ...d, resumen: { ...d.resumen, parrafos: mover(d.resumen.parrafos, i, -1) } }))}>
                                <ArrowUp className="h-4 w-4" />
                            </Button>
                            <Button type="button" size="icon" variant="outline" disabled={i === resumen.parrafos.length - 1} aria-label="Bajar párrafo"
                                onClick={() => actualizar((d) => ({ ...d, resumen: { ...d.resumen, parrafos: mover(d.resumen.parrafos, i, 1) } }))}>
                                <ArrowDown className="h-4 w-4" />
                            </Button>
                            <Button type="button" size="icon" variant="destructive" aria-label="Eliminar párrafo"
                                onClick={() => actualizar((d) => ({ ...d, resumen: { ...d.resumen, parrafos: d.resumen.parrafos.filter((_, j) => j !== i) } }))}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                ))}
                <Button type="button" size="sm" variant="outline" disabled={resumen.parrafos.length >= MAX_PARRAFOS}
                    onClick={() => actualizar((d) => ({ ...d, resumen: { ...d.resumen, parrafos: [...d.resumen.parrafos, { texto: '' }] } }))}>
                    <Plus className="mr-1 h-4 w-4" /> Agregar párrafo
                </Button>
            </Seccion>

            <Seccion titulo="Flujo económico (pasos)">
                <div className="grid gap-3 sm:grid-cols-2">
                    <Campo label="Título">
                        <Input value={flujo.titulo} maxLength={150}
                            onChange={(e) => actualizar((d) => ({ ...d, flujo: { ...d.flujo, titulo: e.target.value } }))} />
                    </Campo>
                    <Campo label="Subtítulo">
                        <Input value={flujo.subtitulo}
                            onChange={(e) => actualizar((d) => ({ ...d, flujo: { ...d.flujo, subtitulo: e.target.value } }))} />
                    </Campo>
                </div>
                {flujo.pasos.map((paso, i) => (
                    <div key={i} className="flex items-start gap-2 rounded-md bg-muted/30 p-3">
                        <span className="mt-2 w-5 text-center text-sm font-bold text-primary">{i + 1}</span>
                        <div className="flex-1 space-y-2">
                            <Input placeholder="Título del paso" value={paso.titulo} maxLength={150}
                                onChange={(e) => actualizar((d) => ({
                                    ...d,
                                    flujo: { ...d.flujo, pasos: d.flujo.pasos.map((x, j) => (j === i ? { ...x, titulo: e.target.value } : x)) },
                                }))} />
                            <Textarea rows={2} placeholder="Descripción" value={paso.descripcion}
                                onChange={(e) => actualizar((d) => ({
                                    ...d,
                                    flujo: { ...d.flujo, pasos: d.flujo.pasos.map((x, j) => (j === i ? { ...x, descripcion: e.target.value } : x)) },
                                }))} />
                        </div>
                        <div className="flex flex-col gap-1">
                            <Button type="button" size="icon" variant="outline" disabled={i === 0} aria-label="Subir paso"
                                onClick={() => actualizar((d) => ({ ...d, flujo: { ...d.flujo, pasos: mover(d.flujo.pasos, i, -1) } }))}>
                                <ArrowUp className="h-4 w-4" />
                            </Button>
                            <Button type="button" size="icon" variant="outline" disabled={i === flujo.pasos.length - 1} aria-label="Bajar paso"
                                onClick={() => actualizar((d) => ({ ...d, flujo: { ...d.flujo, pasos: mover(d.flujo.pasos, i, 1) } }))}>
                                <ArrowDown className="h-4 w-4" />
                            </Button>
                            <Button type="button" size="icon" variant="destructive" aria-label="Eliminar paso"
                                onClick={() => actualizar((d) => ({ ...d, flujo: { ...d.flujo, pasos: d.flujo.pasos.filter((_, j) => j !== i) } }))}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    </div>
                ))}
                <Button type="button" size="sm" variant="outline" disabled={flujo.pasos.length >= MAX_PASOS}
                    onClick={() => actualizar((d) => ({
                        ...d,
                        flujo: { ...d.flujo, pasos: [...d.flujo.pasos, { titulo: `${d.flujo.pasos.length + 1}. `, descripcion: '' }] },
                    }))}>
                    <Plus className="mr-1 h-4 w-4" /> Agregar paso
                </Button>
            </Seccion>

            <Seccion titulo="Banner final (antes del footer)">
                <p className="text-xs text-muted-foreground">Es lo último antes del footer. Cada campo vacío usa el valor por defecto. El botón lleva al registro del programa de afiliados.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                    <Campo label="Texto del chip">
                        <Input value={banner.badge} maxLength={80} placeholder={BANNER_RESPALDO.badge} onChange={(e) => cambiarBanner({ badge: e.target.value })} />
                    </Campo>
                    <Campo label="Texto del botón">
                        <Input value={banner.textoBoton} maxLength={120} placeholder={BANNER_RESPALDO.textoBoton} onChange={(e) => cambiarBanner({ textoBoton: e.target.value })} />
                    </Campo>
                </div>
                <Campo label="Título">
                    <Input value={banner.titulo} maxLength={150} placeholder={BANNER_RESPALDO.titulo} onChange={(e) => cambiarBanner({ titulo: e.target.value })} />
                </Campo>
                <Campo label="Descripción">
                    <Textarea rows={3} value={banner.descripcion} placeholder={BANNER_RESPALDO.descripcion} onChange={(e) => cambiarBanner({ descripcion: e.target.value })} />
                </Campo>
                <Campo label="Imagen">
                    <CampoImagenBanner imagen={banner.imagen} imagenRespaldo={BANNER_RESPALDO.imagen}
                        onCambiar={(imagen) => cambiarBanner({ imagen })} />
                </Campo>
                <Campo label="Presentación de la imagen">
                    <Select value={banner.imagenModo ?? 'LATERAL'} onValueChange={(imagenModo) => cambiarBanner({ imagenModo: imagenModo as typeof banner.imagenModo })}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="LATERAL">A un lado, con los textos</SelectItem>
                            <SelectItem value="COMPLETA">Ocupando todo el banner</SelectItem>
                        </SelectContent>
                    </Select>
                </Campo>
                {banner.imagenModo === 'COMPLETA' ? (
                    <div className="grid gap-3 sm:grid-cols-2">
                        <Campo label="Ajuste de la imagen">
                            <Select value={banner.ajusteImagen ?? 'CONTAIN'} onValueChange={(ajusteImagen) => cambiarBanner({ ajusteImagen: ajusteImagen as typeof banner.ajusteImagen })}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="CONTAIN">Mostrar la imagen entera</SelectItem>
                                    <SelectItem value="COVER">Rellenar el bloque (puede recortar bordes)</SelectItem>
                                </SelectContent>
                            </Select>
                        </Campo>
                        <Campo label="Sobre la imagen">
                            <Select value={banner.sobreImagen ?? 'NADA'} onValueChange={(sobreImagen) => cambiarBanner({ sobreImagen: sobreImagen as typeof banner.sobreImagen })}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="NADA">Nada (toda la imagen es el botón)</SelectItem>
                                    <SelectItem value="BOTON">Solo el botón</SelectItem>
                                    <SelectItem value="TEXTOS">Textos y botón</SelectItem>
                                </SelectContent>
                            </Select>
                        </Campo>
                    </div>
                ) : null}
                <CampoVistaBanner banner={banner} onCambiar={cambiarBanner} />
            </Seccion>

        </div>
    );
}
