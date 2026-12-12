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
import ModeloNegocioVista from '@/app/presentation/pages/modelo-negocio/components/ModeloNegocioVista';
import ModeloNegocioFormulario from './ModeloNegocioFormulario';
import { NUEVO, useModeloNegocioModal } from './hooks/useModeloNegocioModal';

interface ModeloNegocioModalProps {
    open: boolean;
    onClose: () => void;
    /** Se invoca tras crear, editar, activar o eliminar (para refrescar vistas dependientes). */
    onChanged?: () => void;
}

export default function ModeloNegocioModal({ open, onClose, onChanged }: ModeloNegocioModalProps) {
    const {
        items, seleccionId, nombre, setNombre, data, setData, modo, setModo, loading, busy, seleccionado,
        aplicarSeleccion, guardar, activar, eliminar,
    } = useModeloNegocioModal(open, onChanged);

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
