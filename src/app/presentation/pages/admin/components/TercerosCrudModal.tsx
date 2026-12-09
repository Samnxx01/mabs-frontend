import PedidosPagination from '@/app/presentation/pages/admin/components/PedidosPagination';
import React from 'react';
import { Loader2, Pencil, Plus, RefreshCw, Search, Settings2, UserRoundCog } from 'lucide-react';
import TipoPersonaCrudSubModal from './TipoPersonaCrudSubModal';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import BloqueoFormularioAviso from '@/app/presentation/components/admin/BloqueoFormularioAviso';
import { useTercerosCrudModal } from './hooks/useTercerosCrudModal';
import { Props, idTercero, esEmpresa } from './hooks/tercerosCrudModalTipos';
import { formatearFechaHoraColombia } from '@/app/utils/fechaColombia';

export default function TercerosCrudModal(props: Props): React.ReactElement {
  const { open, onOpenChange, renderMode = 'modal' } = props;
  const {
    bloqueo,
    cargar,
    seleccionarTipoPersona,
    tiposDisponibles,
    ciudades,
    abrirCrear,
    abrirEditar,
    guardar,
    cambiarEstado,
    rows,
    paginacion,
    total,
    q,
    setQ,
    estado,
    setEstado,
    tipoPersonaFiltro,
    setTipoPersonaFiltro,
    loading,
    saving,
    editorOpen,
    setEditorOpen,
    editando,
    draft,
    setDraft,
    catalogos,
    tiposPersona,
    tipoPersonaModalOpen,
    setTipoPersonaModalOpen,
    confirmarDesactivar,
    setConfirmarDesactivar,
  } = useTercerosCrudModal(props);

  const listaContenido = <>
    <div className="flex flex-col gap-2 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && void cargar()} placeholder="Documento, nombre, correo, teléfono o ciudad" /></div><Select value={estado} onValueChange={setEstado}><SelectTrigger className="sm:w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="true">Activos</SelectItem><SelectItem value="false">Inactivos</SelectItem><SelectItem value="todos">Todos</SelectItem></SelectContent></Select><Select value={tipoPersonaFiltro || 'todos'} onValueChange={(value) => setTipoPersonaFiltro(value === 'todos' ? '' : value)}><SelectTrigger className="sm:w-44"><SelectValue placeholder="Tipo persona" /></SelectTrigger><SelectContent><SelectItem value="todos">Tipo persona: todos</SelectItem>{tiposPersona.map((tipo) => <SelectItem key={tipo.codigo} value={tipo.codigo}>{tipo.nombre}</SelectItem>)}</SelectContent></Select><Button variant="outline" onClick={() => void cargar()} disabled={loading}>{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}</Button><Button onClick={abrirCrear}><Plus className="mr-2 h-4 w-4" />Nuevo tercero</Button></div>
    <p className="text-sm text-muted-foreground">{total} registro(s)</p>
    <div className="overflow-x-auto rounded border"><Table className="min-w-[900px]"><TableHeader><TableRow><TableHead>Documento</TableHead><TableHead>Nombre / razón social</TableHead><TableHead>Contacto</TableHead><TableHead>Ubicación</TableHead><TableHead>Fecha de registro</TableHead><TableHead>Estado</TableHead><TableHead className="text-right">Acciones</TableHead></TableRow></TableHeader><TableBody>{rows.map((item) => <TableRow key={idTercero(item)}><TableCell><strong>{item.tipoDocumento}</strong><br />{item.numeroDocumento}</TableCell><TableCell>{item.razonSocial || item.nombreCompleto || '—'}</TableCell><TableCell>{item.email}<br />{item.telefono}</TableCell><TableCell>{item.ciudad}, {item.departamento}</TableCell><TableCell className="whitespace-nowrap">{formatearFechaHoraColombia(item.createdAt)}</TableCell><TableCell><Badge variant={item.estado ? 'secondary' : 'destructive'}>{item.estado ? 'Activo' : 'Inactivo'}</Badge></TableCell><TableCell className="text-right"><Button size="icon" variant="ghost" onClick={() => abrirEditar(item)}><Pencil className="h-4 w-4" /></Button><Button size="sm" variant="outline" onClick={() => item.estado ? setConfirmarDesactivar(item) : void cambiarEstado(item)}>{item.estado ? 'Desactivar' : 'Reactivar'}</Button></TableCell></TableRow>)}{!loading && rows.length === 0 && <TableRow><TableCell colSpan={7} className="py-10 text-center text-muted-foreground">No hay terceros para mostrar.</TableCell></TableRow>}</TableBody></Table></div>
    <PedidosPagination {...paginacion} etiqueta="terceros" />
  </>;


  return <>
    {renderMode === 'page' ? (
      <div className="container mx-auto max-w-7xl px-3 py-5 text-foreground sm:px-4 sm:py-8">
        <div className="mb-6">
          <h1 className="flex items-center gap-2 text-2xl font-bold md:text-3xl"><UserRoundCog className="h-7 w-7 text-primary" />Administrar terceros</h1>
          <p className="mt-1 text-sm text-muted-foreground">Consulta y administra clientes sin eliminar sus relaciones históricas.</p>
        </div>
        <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground shadow-sm sm:p-6">
          {listaContenido}
        </div>
      </div>
    ) : (
      <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="max-h-[90vh] max-w-6xl overflow-y-auto bg-background text-foreground">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><UserRoundCog className="h-5 w-5" />Administrar terceros</DialogTitle><DialogDescription>Consulta y administra clientes sin eliminar sus relaciones históricas.</DialogDescription></DialogHeader>
        {listaContenido}
      </DialogContent></Dialog>
    )}

    <Dialog open={editorOpen} onOpenChange={(value) => !saving && setEditorOpen(value)}><DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto bg-background text-foreground"><DialogHeader><DialogTitle>{editando ? 'Editar tercero' : 'Nuevo tercero'}</DialogTitle><DialogDescription>{editando ? 'El número de documento no puede modificarse porque identifica las relaciones históricas.' : 'Registra un cliente para facturación y ventas.'}</DialogDescription></DialogHeader><BloqueoFormularioAviso estado={bloqueo} /><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <div>
        <div className="flex items-center justify-between gap-2"><Label>Tipo persona *</Label><Button type="button" size="icon" variant="ghost" className="h-6 w-6" title="Parametrizar tipos de persona" onClick={() => setTipoPersonaModalOpen(true)}><Settings2 className="h-3.5 w-3.5" /></Button></div>
        <Select value={draft.tipoPersona} onValueChange={(value: 'NATURAL' | 'JURIDICA') => { const disponibles = catalogos.tiposDocumento.filter((tipo) => value === 'JURIDICA' ? esEmpresa(tipo) : !esEmpresa(tipo)); setDraft({ ...draft, tipoPersona: value, tipoDocumento: disponibles[0]?.codigo || '', nombreCompleto: '', razonSocial: '' }); }}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {tiposPersona.length > 0
              ? tiposPersona.map((tipo) => <SelectItem key={tipo.codigo} value={tipo.codigo}>{tipo.nombre}</SelectItem>)
              : <><SelectItem value="NATURAL">Natural</SelectItem><SelectItem value="JURIDICA">Jurídica</SelectItem></>}
          </SelectContent>
        </Select>
      </div>
      <div>
        <Label>Tipo documento *</Label>
        <Select value={draft.tipoDocumento} onValueChange={(value) => setDraft({ ...draft, tipoDocumento: value })}>
          <SelectTrigger><SelectValue placeholder="Selecciona" /></SelectTrigger>
          <SelectContent>{tiposDisponibles.map((tipo) => <SelectItem key={tipo.id} value={tipo.codigo}>{tipo.codigo} · {tipo.nombre}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div><Label>Número documento *</Label><Input disabled={Boolean(editando)} value={draft.numeroDocumento} onChange={(e) => setDraft({ ...draft, numeroDocumento: e.target.value })} /></div>
      <div><Label>{draft.tipoPersona === 'JURIDICA' ? 'Razón social' : 'Nombre completo'} *</Label><Input value={draft.tipoPersona === 'JURIDICA' ? draft.razonSocial : draft.nombreCompleto} onChange={(e) => setDraft({ ...draft, [draft.tipoPersona === 'JURIDICA' ? 'razonSocial' : 'nombreCompleto']: e.target.value })} /></div>
      <div><Label>Email *</Label><Input type="email" value={draft.email} onChange={(e) => setDraft({ ...draft, email: e.target.value })} /></div><div><Label>Teléfono *</Label><Input value={draft.telefono} onChange={(e) => setDraft({ ...draft, telefono: e.target.value })} /></div><div className="lg:col-span-3"><Label>Dirección *</Label><Input value={draft.direccion} onChange={(e) => setDraft({ ...draft, direccion: e.target.value })} /></div>
      <div><Label>Departamento *</Label><Select value={draft.departamentoId} onValueChange={(value) => { const dep = catalogos.departamentos.find((item) => item.departamentoId === value); setDraft({ ...draft, departamentoId: value, departamento: dep?.nombre || '', ciudadId: '', ciudad: '' }); }}><SelectTrigger><SelectValue placeholder="Selecciona" /></SelectTrigger><SelectContent>{catalogos.departamentos.map((item) => <SelectItem key={item.departamentoId} value={item.departamentoId}>{item.nombre}</SelectItem>)}</SelectContent></Select></div>
      <div><Label>Ciudad *</Label><Select disabled={!draft.departamentoId} value={draft.ciudadId} onValueChange={(value) => { const ciudad = ciudades.find((item) => item.ciudadId === value); setDraft({ ...draft, ciudadId: value, ciudad: ciudad?.nombre || '' }); }}><SelectTrigger><SelectValue placeholder="Selecciona" /></SelectTrigger><SelectContent>{ciudades.map((item) => <SelectItem key={item.ciudadId} value={item.ciudadId}>{item.nombre}</SelectItem>)}</SelectContent></Select></div>
    </div><DialogFooter><Button variant="outline" onClick={() => setEditorOpen(false)} disabled={saving}>Cancelar</Button><Button onClick={() => void guardar()} disabled={saving || bloqueo.soloLectura}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Guardar</Button></DialogFooter></DialogContent></Dialog>

    <TipoPersonaCrudSubModal open={tipoPersonaModalOpen} onOpenChange={setTipoPersonaModalOpen} onSelect={seleccionarTipoPersona} />

    <AlertDialog open={Boolean(confirmarDesactivar)} onOpenChange={(value) => !value && setConfirmarDesactivar(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>¿Desactivar este tercero?</AlertDialogTitle>
          <AlertDialogDescription>
            {confirmarDesactivar ? `${confirmarDesactivar.razonSocial || confirmarDesactivar.nombreCompleto || confirmarDesactivar.numeroDocumento} quedará inactivo. Podrás reactivarlo luego; sus relaciones históricas no se eliminan.` : ''}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancelar</AlertDialogCancel>
          <AlertDialogAction onClick={() => { const item = confirmarDesactivar; setConfirmarDesactivar(null); if (item) void cambiarEstado(item); }}>Desactivar</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;

}
