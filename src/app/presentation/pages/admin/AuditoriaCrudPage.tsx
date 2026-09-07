import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, History, Loader2, RefreshCw, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import AuditoriaCambiosTable from '@/app/presentation/components/auditoria/AuditoriaCambiosTable';
import auditoriaCrudService, { type AuditoriaCatalogo, type AuditoriaCrudPagina } from '@/app/services/auditoriaCrudService';
import { AUDITORIA_CRUD_BROWSER_EVENT } from '@/app/realtime/dataRealtime';

const VACIA: AuditoriaCrudPagina = { registros: [], total: 0, pagina: 1, limite: 10, totalPaginas: 1 };

export default function AuditoriaCrudPage(): React.ReactElement {
  const [catalogo, setCatalogo] = useState<AuditoriaCatalogo | null>(null);
  const [cargandoCatalogo, setCargandoCatalogo] = useState(true);
  const [cargandoResultados, setCargandoResultados] = useState(false);
  const [rutaId, setRutaId] = useState('');
  const [configId, setConfigId] = useState('');
  const [accion, setAccion] = useState('TODAS');
  const [pagina, setPagina] = useState(1);
  const [consultado, setConsultado] = useState(false);
  const [resultados, setResultados] = useState(VACIA);

  const consultar = useCallback(async (paginaSolicitada = pagina, silencioso = false) => {
    if (!rutaId) return;
    if (!silencioso) setCargandoResultados(true);
    try {
      const data = await auditoriaCrudService.listarPorFormulario({ pagina: paginaSolicitada, limite: 10, accion: accion === 'TODAS' ? '' : accion });
      setResultados(data); setPagina(data.pagina); setConsultado(true);
    } finally { if (!silencioso) setCargandoResultados(false); }
  }, [accion, pagina, rutaId]);

  useEffect(() => {
    let activo = true;
    auditoriaCrudService.catalogoFormularios().then((data) => { if (activo) setCatalogo(data); }).finally(() => { if (activo) setCargandoCatalogo(false); });
    return () => { activo = false; };
  }, []);
  useEffect(() => {
    const listener = (): void => { if (consultado) void consultar(pagina, true); };
    window.addEventListener(AUDITORIA_CRUD_BROWSER_EVENT, listener);
    return () => window.removeEventListener(AUDITORIA_CRUD_BROWSER_EVENT, listener);
  }, [consultado, consultar, pagina]);

  const vista = useMemo(() => catalogo?.vistas.find((item) => item.rutaId === rutaId) || null, [catalogo, rutaId]);
  const formulario = useMemo(() => vista?.formularios.find((item) => item.configId === configId) || null, [vista, configId]);
  useEffect(() => { setConfigId(vista?.formularios[0]?.configId || ''); setPagina(1); setConsultado(false); }, [vista]);
  const botones = [...(formulario?.botones || []), ...(vista?.botonesRuta || [])];

  return (
    <main className="mx-auto w-full max-w-7xl space-y-5 p-3 text-foreground sm:p-6">
      <header className="space-y-1"><h1 className="flex items-center gap-2 text-2xl font-normal sm:text-3xl"><History className="h-7 w-7 text-primary" />Auditoría de formularios</h1><p className="text-sm text-muted-foreground">Consulta las acciones registradas por los CRUD del tenant actual.</p></header>
      <Card className="border-border bg-card text-card-foreground">
        <CardHeader><CardTitle className="text-lg font-normal">Buscar historial</CardTitle><CardDescription>Selecciona la vista y el formulario relacionado.</CardDescription></CardHeader>
        <CardContent className="space-y-4">
          {cargandoCatalogo ? <div className="flex items-center gap-2 py-4 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Cargando relaciones...</div> : null}
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2"><Label htmlFor="auditoria-vista">Vista (rutaseguridads)</Label><select id="auditoria-vista" value={rutaId} onChange={(e) => setRutaId(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Seleccionar vista</option>{(catalogo?.vistas || []).map((item) => <option key={item.rutaId} value={item.rutaId}>{item.nombre} · {item.path}</option>)}</select></div>
            <div className="space-y-2"><Label htmlFor="auditoria-formulario">Modal / page / formulario</Label><select id="auditoria-formulario" value={configId} onChange={(e) => setConfigId(e.target.value)} disabled={!vista?.formularios.length} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-60"><option value="">{vista?.formularios.length ? 'Seleccionar formulario' : 'Sin formulario asociado'}</option>{(vista?.formularios || []).map((item) => <option key={item.configId} value={item.configId}>{item.nombre} · {item.formularioComponent || 'sin componente'}</option>)}</select></div>
          </div>
          {vista ? <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-3 sm:p-4">
            <div className="flex flex-wrap items-center gap-2 text-sm font-normal">{vista.asociadoGobernanza ? <CheckCircle2 className="h-4 w-4 text-success" /> : <AlertTriangle className="h-4 w-4 text-destructive" />}<span>{vista.asociadoGobernanza ? 'Vista asociada a Gobernanza' : 'Vista sin identificador de Gobernanza'}</span><code className="break-all rounded bg-background px-2 py-1 text-xs">rutaId: {vista.rutaId}</code></div>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{botones.map((boton, index) => <button type="button" key={`${boton.accionId}-${index}`} onClick={() => setAccion(({ POST: 'CREAR', PUT: 'MODIFICAR', PATCH: 'MODIFICAR', DELETE: 'ELIMINAR' } as Record<string,string>)[boton.method] || 'TODAS')} className="rounded-md border border-border bg-background p-3 text-left text-xs font-normal hover:border-primary"><span className="flex justify-between gap-2"><span>{boton.titulo || boton.method}</span><span className={boton.asociado ? 'text-success' : 'text-destructive'}>{boton.asociado ? 'ASOCIADO' : 'SIN ID'}</span></span><span className="mt-1 block break-all text-muted-foreground">{boton.method} · {boton.accionId || 'IDENTIFICADOR AUSENTE'}</span></button>)}</div>
          </div> : null}
          <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="w-full space-y-2 sm:max-w-xs"><Label>Acción</Label><select value={accion} onChange={(e) => { setAccion(e.target.value); setPagina(1); }} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="TODAS">Todas las acciones</option>{['CREAR','MODIFICAR','DESACTIVAR','REACTIVAR','ELIMINAR'].map((item) => <option key={item}>{item}</option>)}</select></div>
            <Button type="button" disabled={!rutaId || cargandoResultados} onClick={() => void consultar(1)} className="w-full sm:w-auto">{cargandoResultados ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}Consultar auditoría</Button>
          </div>
        </CardContent>
      </Card>
      {consultado ? <Card className="border-border bg-card text-card-foreground"><CardHeader className="flex-row items-center justify-between"><div><CardTitle className="text-lg font-normal">Resultados</CardTitle><CardDescription>{resultados.total} evento(s)</CardDescription></div><Button variant="outline" size="sm" onClick={() => void consultar(pagina)}><RefreshCw className="mr-2 h-4 w-4" />Actualizar</Button></CardHeader><CardContent className="space-y-3">
        {!resultados.registros.length ? <div className="rounded-md border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No hay auditorías registradas para el filtro seleccionado.</div> : resultados.registros.map((registro) => { const usuario = registro.usuarioCorreo || registro.usuarioId?.correo || registro.usuarioId?.email || registro.usuarioId?.nombre || registro.usuarioId?.nombreUsuario || 'Usuario autenticado'; return <article key={registro._id} className="rounded-lg border border-border bg-muted/20 p-3 text-sm"><div className="grid gap-2 sm:grid-cols-[1fr_auto] sm:items-start"><div className="min-w-0"><div className="flex flex-wrap gap-2"><span className="rounded bg-primary/10 px-2 py-1 text-xs font-normal text-primary">{registro.accion}</span><span className="break-all text-xs text-muted-foreground">{registro.entidad} · {registro.entidadId}</span></div><p className="mt-2 font-normal">{usuario}</p></div><time className="text-xs text-muted-foreground">{new Date(registro.createdAt).toLocaleString('es-CO')}</time></div><details className="mt-3"><summary className="cursor-pointer text-sm font-normal text-primary">Ver cambios</summary><div className="mt-2 overflow-x-auto"><AuditoriaCambiosTable registro={registro} /></div></details></article>; })}
        <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between"><span className="text-xs text-muted-foreground">Página {resultados.pagina} de {resultados.totalPaginas}</span><div className="grid grid-cols-2 gap-2"><Button variant="outline" disabled={pagina <= 1 || cargandoResultados} onClick={() => void consultar(pagina - 1)}>Anterior</Button><Button variant="outline" disabled={pagina >= resultados.totalPaginas || cargandoResultados} onClick={() => void consultar(pagina + 1)}>Siguiente</Button></div></div>
      </CardContent></Card> : null}
    </main>
  );
}
