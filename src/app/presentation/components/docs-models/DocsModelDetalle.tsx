import { useEffect, useState } from 'react';
import { ArrowLeft, Loader2, Save } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
    actualizarUsoDocsModel,
    obtenerDocsModel,
    type DocsModelItem,
} from '@/app/services/docsModelsService';

/** Mensaje legible a partir de un error desconocido. */
const mensajeError = (e: unknown): string => (e instanceof Error ? e.message : 'Error inesperado');

/**
 * Detalle de una colección: descripción, uso editable y tabla de campos con
 * su uso editable. Guarda con PATCH `/api/docs-models/:nombre/uso`.
 */
export default function DocsModelDetalle({ nombre, onVolver }: { nombre: string; onVolver: () => void }) {
    const [doc, setDoc] = useState<DocsModelItem | null>(null);
    const [uso, setUso] = useState('');
    const [usoCampos, setUsoCampos] = useState<Record<string, string>>({});
    const [cargando, setCargando] = useState(true);
    const [guardando, setGuardando] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [guardado, setGuardado] = useState(false);

    useEffect(() => {
        let activo = true;
        setCargando(true);
        obtenerDocsModel(nombre)
            .then((d) => {
                if (!activo) return;
                setDoc(d);
                setUso(d.uso || '');
                setUsoCampos(Object.fromEntries((d.campos ?? []).map((c) => [c.nombre, c.uso || ''])));
            })
            .catch((e) => activo && setError(mensajeError(e)))
            .finally(() => activo && setCargando(false));
        return () => { activo = false; };
    }, [nombre]);

    const guardar = async () => {
        if (!doc) return;
        setGuardando(true);
        setError(null);
        try {
            const actualizado = await actualizarUsoDocsModel(doc.modelo, { uso, campos: usoCampos });
            setDoc(actualizado);
            setGuardado(true);
            setTimeout(() => setGuardado(false), 2000);
        } catch (e) {
            setError(mensajeError(e));
        } finally {
            setGuardando(false);
        }
    };

    if (cargando) return <Loader2 className="w-5 h-5 animate-spin" />;
    if (!doc) return <p className="text-destructive text-sm">{error ?? 'No encontrado'}</p>;

    return (
        <div className="space-y-4">
            <Button variant="ghost" size="sm" onClick={onVolver}>
                <ArrowLeft className="w-4 h-4 mr-1" /> Volver
            </Button>
            <Card>
                <CardHeader>
                    <CardTitle className="flex flex-wrap items-center gap-2">
                        {doc.modelo}
                        <Badge variant="outline" className="font-mono">→ {doc.coleccion}</Badge>
                        <Badge variant="secondary">{doc.moduloTitulo}</Badge>
                    </CardTitle>
                    <p className="text-xs text-muted-foreground font-mono">{doc.archivo}</p>
                </CardHeader>
                <CardContent className="space-y-3">
                    <p className="text-sm">{doc.descripcion}</p>
                    <label className="text-xs font-medium">Uso de la colección</label>
                    <Textarea value={uso} onChange={(e) => setUso(e.target.value)} rows={3} placeholder="¿Para qué se usa esta colección?" />
                </CardContent>
            </Card>

            <Card>
                <CardHeader><CardTitle className="text-base">Campos ({doc.campos?.length ?? 0})</CardTitle></CardHeader>
                <CardContent className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-xs text-muted-foreground border-b">
                                <th className="py-2 pr-3">Campo</th>
                                <th className="pr-3">Tipo</th>
                                <th className="pr-3">Referencia / nota</th>
                                <th>Uso</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(doc.campos ?? []).map((c) => (
                                <tr key={c.nombre} className="border-b align-top">
                                    <td className="py-2 pr-3 font-mono">{c.nombre}</td>
                                    <td className="pr-3"><Badge variant="outline">{c.tipo}</Badge></td>
                                    <td className="pr-3 text-xs text-muted-foreground">
                                        {c.referencia ? `→ ${c.referencia}` : ''} {c.nota}
                                    </td>
                                    <td className="min-w-[220px]">
                                        <Input
                                            value={usoCampos[c.nombre] ?? ''}
                                            onChange={(e) => setUsoCampos((p) => ({ ...p, [c.nombre]: e.target.value }))}
                                            placeholder="Uso del campo"
                                        />
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </CardContent>
            </Card>

            {error && <p className="text-destructive text-sm">{error}</p>}
            <Button onClick={guardar} disabled={guardando}>
                {guardando ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Save className="w-4 h-4 mr-1" />}
                {guardado ? 'Guardado' : 'Guardar usos'}
            </Button>
        </div>
    );
}

