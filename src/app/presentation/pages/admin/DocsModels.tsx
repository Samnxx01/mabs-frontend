import { BookOpen, ChevronRight, Loader2, RefreshCw, Search } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import DocsModelDetalle from '@/app/presentation/components/docs-models/DocsModelDetalle';
import { useDocsModels } from './hooks/useDocsModels';

/**
 * Página de consulta de la documentación de colecciones MongoDB.
 *
 * - Filtra por módulo y texto (modelo, colección, descripción, uso).
 * - Busca en qué colecciones aparece un campo.
 * - Abre el detalle de una colección y permite editar su "uso".
 * - Muestra el estado del watcher y permite forzar la sincronización.
 */
export default function DocsModels() {
    const {
        modulos, modulo, q, pagina, setFiltros, campoQ, setCampoQ, items, total, totalPaginas,
        camposHallados, setCamposHallados, watcher, seleccion, setSeleccion, cargando, error,
        buscarCampo, sincronizar,
    } = useDocsModels();

    if (seleccion) {
        return <div className="p-4"><DocsModelDetalle nombre={seleccion} onVolver={() => setSeleccion(null)} /></div>;
    }

    return (
        <div className="p-4 space-y-4">
            <div className="flex flex-wrap items-center gap-3">
                <BookOpen className="w-6 h-6" />
                <h1 className="text-xl font-semibold">Documentación de colecciones</h1>
                <Badge variant="secondary">{total} modelos</Badge>
                <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
                    {watcher && (
                        <span>
                            Watcher {watcher.activo ? 'activo' : 'inactivo'}
                            {watcher.ultimaEjecucion ? ` · última sync ${new Date(watcher.ultimaEjecucion).toLocaleString()}` : ''}
                            {watcher.ultimoError ? ` · error: ${watcher.ultimoError}` : ''}
                        </span>
                    )}
                    <Button variant="outline" size="sm" onClick={sincronizar} disabled={cargando}>
                        <RefreshCw className="w-4 h-4 mr-1" /> Sincronizar
                    </Button>
                </div>
            </div>

            <div className="grid gap-2 md:grid-cols-3">
                <div className="relative">
                    <Search className="w-4 h-4 absolute left-2 top-3 text-muted-foreground" />
                    <Input className="pl-8" placeholder="Buscar modelo, colección o uso…" value={q}
                        onChange={(e) => setFiltros((f) => ({ ...f, q: e.target.value, pagina: 1 }))} />
                </div>
                <select
                    className="h-10 rounded-md border bg-background px-3 text-sm"
                    value={modulo}
                    onChange={(e) => setFiltros((f) => ({ ...f, modulo: e.target.value, pagina: 1 }))}
                >
                    <option value="">Todos los módulos</option>
                    {modulos.map((m) => (
                        <option key={m.modulo} value={m.modulo}>{m.titulo || m.modulo} ({m.modelos})</option>
                    ))}
                </select>
                <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void buscarCampo(); }}>
                    <Input placeholder="¿Dónde se usa el campo…?" value={campoQ} onChange={(e) => setCampoQ(e.target.value)} />
                    <Button type="submit" variant="outline">Campo</Button>
                </form>
            </div>

            {error && <p className="text-destructive text-sm">{error}</p>}

            {camposHallados && (
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base flex items-center justify-between">
                            Campo «{campoQ}» en {camposHallados.length} colecciones
                            <Button variant="ghost" size="sm" onClick={() => setCamposHallados(null)}>Cerrar</Button>
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1 text-sm">
                        {camposHallados.map((h) => (
                            <button key={h.archivo} type="button" className="block w-full text-left hover:bg-muted rounded px-2 py-1"
                                onClick={() => setSeleccion(h.modelo)}>
                                <span className="font-medium">{h.modelo}</span>{' '}
                                <span className="text-muted-foreground font-mono text-xs">
                                    → {h.coleccion} · {h.campos.map((c) => `${c.nombre}:${c.tipo}`).join(', ')}
                                </span>
                            </button>
                        ))}
                    </CardContent>
                </Card>
            )}

            <div className="grid gap-2">
                {cargando && <Loader2 className="w-5 h-5 animate-spin" />}
                {items.map((m) => (
                    <button key={m._id} type="button" onClick={() => setSeleccion(m.modelo)}
                        className="flex items-center gap-3 rounded-md border p-3 text-left hover:bg-muted">
                        <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="font-medium">{m.modelo}</span>
                                <Badge variant="outline" className="font-mono">→ {m.coleccion}</Badge>
                                <Badge variant="secondary">{m.moduloTitulo}</Badge>
                                <span className="text-xs text-muted-foreground">{m.totalCampos} campos</span>
                            </div>
                            <p className="text-xs text-muted-foreground truncate">{m.uso || m.descripcion}</p>
                        </div>
                        <ChevronRight className="w-4 h-4 shrink-0" />
                    </button>
                ))}
                {!cargando && items.length === 0 && <p className="text-sm text-muted-foreground">Sin resultados.</p>}
            </div>

            <div className="flex items-center justify-center gap-3 text-sm">
                <Button variant="outline" size="sm" disabled={pagina <= 1} onClick={() => setFiltros((f) => ({ ...f, pagina: f.pagina - 1 }))}>Anterior</Button>
                <span>Página {pagina} de {totalPaginas}</span>
                <Button variant="outline" size="sm" disabled={pagina >= totalPaginas} onClick={() => setFiltros((f) => ({ ...f, pagina: f.pagina + 1 }))}>Siguiente</Button>
            </div>
        </div>
    );
}
