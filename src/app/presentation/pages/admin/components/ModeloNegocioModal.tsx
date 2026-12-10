import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { CheckCircle2, Code2, Eye, FilePenLine, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
    activarModeloNegocio,
    actualizarModeloNegocio,
    crearModeloNegocio,
    eliminarModeloNegocio,
    listarModeloNegocio,
    type ModeloNegocioContenido,
    type ModeloNegocioItem,
} from '@/app/services/modeloNegocioService';
import ModeloNegocioVista from '@/app/presentation/pages/modelo-negocio/components/ModeloNegocioVista';
import ModeloNegocioFormulario from './ModeloNegocioFormulario';

const NUEVO = '__nuevo__';

type Modo = 'formulario' | 'previsualizar' | 'json';

/** Estructura sin textos para crear un contenido desde cero. */
const CONTENIDO_EN_BLANCO: ModeloNegocioContenido = {
    hero: { badge: '', tituloLinea1: '', tituloLinea2: '', subtitulo: '' },
    resumen: { titulo: '', parrafos: [] },
    flujo: { titulo: '', subtitulo: '', pasos: [] },
    cta: {
        titulo: '',
        subtitulo: '',
        botonPrimario: { texto: '', ruta: '' },
        botonSecundario: { texto: '', ruta: '' },
        nota: '',
    },
    banner: { badge: '', titulo: '', descripcion: '', textoBoton: '', imagen: '' },
};

const mensajeError = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

interface ModeloNegocioModalProps {
    open: boolean;
    onClose: () => void;
    /** Se invoca tras crear, editar, activar o eliminar (para refrescar vistas dependientes). */
    onChanged?: () => void;
}

export default function ModeloNegocioModal({ open, onClose, onChanged }: ModeloNegocioModalProps) {
    const [items, setItems] = useState<ModeloNegocioItem[]>([]);
    const [seleccionId, setSeleccionId] = useState<string>(NUEVO);
    const [nombre, setNombre] = useState('');
    const [data, setData] = useState<ModeloNegocioContenido>(CONTENIDO_EN_BLANCO);
    const [modo, setModo] = useState<Modo>('formulario');
    const [loading, setLoading] = useState(false);
    const [busy, setBusy] = useState(false);

    const seleccionado = items.find((i) => i.iud === seleccionId) ?? null;

    const aplicarSeleccion = useCallback((lista: ModeloNegocioItem[], id: string) => {
        const item = lista.find((i) => i.iud === id);
        setSeleccionId(item ? item.iud : NUEVO);
        setNombre(item?.nombre ?? '');
        setData(item ? item.contenido : CONTENIDO_EN_BLANCO);
    }, []);

    /** GET: carga las versiones existentes y selecciona `idPreferido` (o la activa / la primera). */
    const cargar = useCallback(async (idPreferido?: string) => {
        setLoading(true);
        try {
            const res = await listarModeloNegocio();
            const lista = Array.isArray(res?.items) ? res.items : [];
            setItems(lista);
            aplicarSeleccion(lista, idPreferido ?? lista.find((i) => i.activo)?.iud ?? lista[0]?.iud ?? NUEVO);
        } catch (e) {
            toast.error(mensajeError(e, 'No se pudieron cargar los contenidos.'));
        } finally {
            setLoading(false);
        }
    }, [aplicarSeleccion]);

    useEffect(() => {
        if (open) {
            setModo('formulario');
            void cargar();
        }
    }, [open, cargar]);

    const ejecutar = async (accion: () => Promise<string | undefined>, exito: string, falla: string) => {
        setBusy(true);
        try {
            const idResultante = await accion();
            toast.success(exito);
            await cargar(idResultante);
            onChanged?.();
        } catch (e) {
            toast.error(mensajeError(e, falla));
        } finally {
            setBusy(false);
        }
    };

    const guardar = () => {
        if (!nombre.trim()) {
            toast.warning('Escribe un nombre para identificar este contenido.');
            return;
        }
        void ejecutar(async () => {
            if (seleccionado) {
                const res = await actualizarModeloNegocio(seleccionado.iud, { nombre, contenido: data });
                return res.item.iud;
            }
            // El primer contenido creado queda activo para que la página pública tenga qué mostrar.
            const res = await crearModeloNegocio({ nombre, contenido: data, activo: items.length === 0 });
            return res.item.iud;
        }, seleccionado ? 'Contenido actualizado.' : 'Contenido creado.', 'No se pudo guardar el contenido.');
    };

    const activar = () => {
        if (!seleccionado) return;
        void ejecutar(async () => {
            await activarModeloNegocio(seleccionado.iud);
            return seleccionado.iud;
        }, 'Contenido activado: ya se muestra en la página pública.', 'No se pudo activar el contenido.');
    };

    const eliminar = () => {
        if (!seleccionado) return;
        void ejecutar(async () => {
            await eliminarModeloNegocio(seleccionado.iud);
            return undefined;
        }, 'Contenido eliminado.', 'No se pudo eliminar el contenido.');
    };

    return (
        <Dialog open={open} onOpenChange={(v) => { if (!v && !busy) onClose(); }}>
            <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>Contenidos de Modelo de Negocio</DialogTitle>
                    <DialogDescription>
                        Selecciona un contenido existente para modificarlo o eliminarlo, o crea uno nuevo.
                        La página pública muestra el contenido marcado como activo.
                    </DialogDescription>
                </DialogHeader>

                {loading ? (
                    <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin" /></div>
                ) : (
                    <div className="space-y-4">
                        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
                            <div className="space-y-1">
                                <Label className="text-xs text-muted-foreground">Contenido</Label>
                                <Select value={seleccionId} onValueChange={(v) => aplicarSeleccion(items, v)} disabled={busy}>
                                    <SelectTrigger><SelectValue placeholder="Selecciona un contenido" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value={NUEVO}>+ Nuevo contenido</SelectItem>
                                        {items.map((i) => (
                                            <SelectItem key={i.iud} value={i.iud}>
                                                {i.nombre}{i.activo ? ' · ACTIVO' : ''}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <Button type="button" variant="outline" onClick={() => aplicarSeleccion(items, NUEVO)} disabled={busy}>
                                <Plus className="mr-2 h-4 w-4" /> Nuevo
                            </Button>
                        </div>

                        <div className="flex flex-wrap items-end gap-3">
                            <div className="min-w-[220px] flex-1 space-y-1">
                                <Label className="text-xs text-muted-foreground">Nombre del contenido</Label>
                                <Input value={nombre} maxLength={120} placeholder="Ej: Campaña octubre"
                                    onChange={(e) => setNombre(e.target.value)} />
                            </div>
                            {seleccionado && (
                                <Badge variant={seleccionado.activo ? 'default' : 'secondary'}>
                                    {seleccionado.activo ? 'Activo en la página pública' : 'Inactivo'}
                                </Badge>
                            )}
                                            <div className="flex gap-1">
                                {([
                                    ['formulario', 'Editar', FilePenLine],
                                    ['previsualizar', 'Previsualizar', Eye],
                                    ['json', 'Respuesta (GET)', Code2],
                                ] as const).map(([valor, etiqueta, Icono]) => (
                                    <Button key={valor} type="button" size="sm"
                                        variant={modo === valor ? 'default' : 'outline'}
                                        onClick={() => setModo(valor)}>
                                        <Icono className="mr-1 h-4 w-4" /> {etiqueta}
                                    </Button>
                                ))}
                            </div>
                        </div>

                        {modo === 'json' && (
                            <pre className="max-h-[50vh] overflow-auto rounded-lg border bg-muted/30 p-3 text-xs">
                                {JSON.stringify(seleccionado ?? { nombre, contenido: data }, null, 2)}
                            </pre>
                        )}
                        {modo === 'previsualizar' && (
                            <div className="space-y-2">
                                <p className="text-xs text-muted-foreground">
                                    Así se verá la página pública con los datos actuales del formulario (aún sin guardar).
                                </p>
                                <div className="max-h-[60vh] overflow-y-auto rounded-lg border">
                                    <ModeloNegocioVista contenido={data} compacto />
                                </div>
                            </div>
                        )}
                        {modo === 'formulario' && <ModeloNegocioFormulario data={data} onChange={setData} />}

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
                            {seleccionado ? (
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button type="button" variant="destructive" disabled={busy || seleccionado.activo}
                                            title={seleccionado.activo ? 'Activa otro contenido para poder eliminar este' : undefined}>
                                            <Trash2 className="mr-2 h-4 w-4" /> Eliminar
                                        </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                            <AlertDialogTitle>¿Eliminar este contenido?</AlertDialogTitle>
                                            <AlertDialogDescription>
                                                Se eliminará definitivamente <strong>{seleccionado.nombre}</strong>. Esta acción no se puede deshacer.
                                            </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                            <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                            <AlertDialogAction
                                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                                onClick={eliminar}
                                            >
                                                Eliminar
                                            </AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            ) : <span />}

                            <div className="flex flex-wrap gap-3">
                                {seleccionado && !seleccionado.activo && (
                                    <Button type="button" variant="outline" onClick={activar} disabled={busy}>
                                        <CheckCircle2 className="mr-2 h-4 w-4" /> Activar
                                    </Button>
                                )}
                                <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cerrar</Button>
                                <Button type="button" onClick={guardar} disabled={busy}>
                                    {busy ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                    {seleccionado ? 'Guardar cambios' : 'Crear contenido'}
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
