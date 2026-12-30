import Precarga from '@/app/presentation/components/common/Precarga';
import React from 'react';
import { Loader2, Plus, Save } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useInventarioLibroFiscalCatalogoTenantModal, type CatalogoTenantModo } from './hooks/useInventarioLibroFiscalCatalogoTenantModal';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_LIBRO_FISCAL_CATALOGO } from '@/app/presentation/components/ayuda/contenidos/ayudaInventario';
export type { CatalogoTenantModo } from './hooks/useInventarioLibroFiscalCatalogoTenantModal';

type Props = {
  open: boolean;
  modo: CatalogoTenantModo;
  onOpenChange: (open: boolean) => void;
  onSaved?: () => void;
};

const titulos: Record<CatalogoTenantModo, string> = {
  'tipos-libro': 'Tipos de libro fiscal',
  periodicidades: 'Periodicidades de libro fiscal',
};

export default function InventarioLibroFiscalCatalogoTenantModal({
  open,
  modo,
  onOpenChange,
  onSaved,
}: Props): React.ReactElement {
  const {
    rows,
    draft,
    setDraft,
    loading,
    saving,
    agregar,
    guardar,
    alternarActivo,
  } = useInventarioLibroFiscalCatalogoTenantModal({ open, modo, onSaved });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-3xl overflow-y-auto border-border bg-background text-foreground">
        <DialogHeader>
          <DialogTitle>{titulos[modo]}</DialogTitle>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-inventariolibrofiscalcatalogotenantmodal-1" tema="catálogo de libros fiscales" bloques={AYUDA_LIBRO_FISCAL_CATALOGO} />

        <div className="grid gap-3 md:grid-cols-[1fr_1.4fr_auto]">
          <div className="space-y-2">
            <Label>Codigo</Label>
            <Input value={draft.codigo} onChange={(event) => setDraft((prev) => ({ ...prev, codigo: event.target.value }))} />
          </div>
          <div className="space-y-2">
            <Label>Nombre</Label>
            <Input value={draft.nombre} onChange={(event) => setDraft((prev) => ({ ...prev, nombre: event.target.value }))} />
          </div>
          <div className="flex items-end">
            <Button type="button" onClick={agregar}>
              <Plus className="h-4 w-4" />
              Agregar
            </Button>
          </div>
        </div>

        <div className="max-h-72 overflow-auto rounded-md border border-border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Codigo</TableHead>
                <TableHead>Nombre</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-6 text-center text-sm text-muted-foreground"><Precarga variante="seccion" mensaje="Cargando catalogo" /></TableCell>
                </TableRow>
              ) : rows.length ? rows.map((row) => (
                <TableRow key={row.codigo}>
                  <TableCell>{row.codigo}</TableCell>
                  <TableCell>{row.nombre}</TableCell>
                  <TableCell>
                    <Badge variant={row.activo ? 'default' : 'secondary'}>{row.activo ? 'ACTIVO' : 'INACTIVO'}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => alternarActivo(row.codigo)}
                    >
                      {row.activo ? 'Desactivar' : 'Activar'}
                    </Button>
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow>
                  <TableCell colSpan={4} className="py-6 text-center text-sm text-muted-foreground">
                    No hay registros parametrizados.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cerrar
          </Button>
          <Button type="button" onClick={() => void guardar()} disabled={saving || loading}>
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Guardar catalogo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
