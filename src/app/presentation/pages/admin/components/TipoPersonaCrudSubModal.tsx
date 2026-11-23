import React from 'react';
import { Loader2, Pencil, Plus, RefreshCw, Search, UserCog2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import BloqueoFormularioAviso from '@/app/presentation/components/admin/BloqueoFormularioAviso';
import { useTipoPersonaCrudSubModal } from './hooks/useTipoPersonaCrudSubModal';
import { Props, idTipoPersona } from './hooks/tipoPersonaCrudSubModalTipos';
export type { TipoPersonaSeleccionado } from './hooks/tipoPersonaCrudSubModalTipos';

export default function TipoPersonaCrudSubModal(props: Props): React.ReactElement {
  const { open, onOpenChange, onSelect } = props;
  const {
    bloqueo,
    cargar,
    abrirCrear,
    abrirEditar,
    guardar,
    cambiarEstado,
    usar,
    rows,
    total,
    q,
    setQ,
    estado,
    setEstado,
    loading,
    saving,
    editorOpen,
    setEditorOpen,
    editando,
    draft,
    setDraft,
  } = useTipoPersonaCrudSubModal(props);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto bg-background text-foreground">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserCog2 className="h-5 w-5" />
              Parametrizar tipos de persona
            </DialogTitle>
            <DialogDescription>
              Crea, edita o activa/desactiva los tipos de persona disponibles para terceros.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void cargar()}
                placeholder="Código, nombre o descripción"
              />
            </div>
            <Select value={estado} onValueChange={setEstado}>
              <SelectTrigger className="sm:w-44">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="true">Activos</SelectItem>
                <SelectItem value="false">Inactivos</SelectItem>
                <SelectItem value="todos">Todos</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => void cargar()} disabled={loading}>
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
            </Button>
            <Button onClick={abrirCrear}>
              <Plus className="mr-2 h-4 w-4" />
              Nuevo tipo de persona
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">{total} registro(s)</p>

          <div className="overflow-x-auto rounded border">
            <Table className="min-w-[640px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Código</TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Descripción</TableHead>
                  <TableHead>Cód. DIAN</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((item) => (
                  <TableRow key={idTipoPersona(item)}>
                    <TableCell>
                      <strong>{item.codigo}</strong>
                    </TableCell>
                    <TableCell>{item.nombre}</TableCell>
                    <TableCell>{item.descripcion || '—'}</TableCell>
                    <TableCell>{item.codigoDian || '—'}</TableCell>
                    <TableCell>
                      <Badge variant={item.estado ? 'secondary' : 'destructive'}>
                        {item.estado ? 'Activo' : 'Inactivo'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {onSelect && (
                        <Button size="sm" variant="default" className="mr-2" onClick={() => usar(item)}>
                          Usar
                        </Button>
                      )}
                      <Button size="icon" variant="ghost" onClick={() => abrirEditar(item)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => void cambiarEstado(item)}>
                        {item.estado ? 'Desactivar' : 'Reactivar'}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {!loading && rows.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                      No hay tipos de persona para mostrar.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={editorOpen} onOpenChange={(value) => !saving && setEditorOpen(value)}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto bg-background text-foreground">
          <DialogHeader>
            <DialogTitle>{editando ? 'Editar tipo de persona' : 'Nuevo tipo de persona'}</DialogTitle>
            <DialogDescription>
              {editando
                ? 'El código no puede modificarse si ya hay terceros usando este tipo de persona.'
                : 'Registra un nuevo tipo de persona para el catálogo de terceros.'}
            </DialogDescription>
          </DialogHeader>
          <BloqueoFormularioAviso estado={bloqueo} />
          <div className="grid gap-3">
            <div>
              <Label>Código *</Label>
              <Input
                value={draft.codigo}
                onChange={(e) => setDraft({ ...draft, codigo: e.target.value.toUpperCase() })}
                placeholder="NATURAL"
              />
            </div>
            <div>
              <Label>Nombre *</Label>
              <Input
                value={draft.nombre}
                onChange={(e) => setDraft({ ...draft, nombre: e.target.value })}
                placeholder="Persona natural"
              />
            </div>
            <div>
              <Label>Descripción</Label>
              <Input
                value={draft.descripcion}
                onChange={(e) => setDraft({ ...draft, descripcion: e.target.value })}
              />
            </div>
            <div>
              <Label>Código DIAN</Label>
              <Input
                value={draft.codigoDian}
                onChange={(e) => setDraft({ ...draft, codigoDian: e.target.value })}
                placeholder="1 = Jurídica · 2 = Natural"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditorOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={() => void guardar()} disabled={saving || bloqueo.soloLectura}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Guardar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );

}
