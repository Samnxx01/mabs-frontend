import Precarga from '@/app/presentation/components/common/Precarga';
import { DownloadCloud, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { reglasContablesUi } from './reglasContablesUi';
import { useCatalogoCodigosDianModal } from './hooks/useCatalogoCodigosDianModal';
import AyudaFlujo from '@/app/presentation/components/ayuda/AyudaFlujo';
import { AYUDA_CODIGOS_DIAN } from '@/app/presentation/components/ayuda/contenidos/ayudaContabilidad';

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Administración del catálogo de códigos DIAN (dominio DIAN_TRIBUTOS, scope global).
 * La lista DIAN del formulario se alimenta del dominio DIAN_LISTAS del mismo catálogo;
 * si ese dominio aún no está parametrizado, se captura como texto libre.
 */
export default function CatalogoCodigosDianModal({ open, onOpenChange }: Props): React.ReactElement {
  const {
    items,
    listas,
    loading,
    submitting,
    draft,
    setDraft,
    crear,
    alternarEstado,
    cargarOficiales,
    eliminar,
  } = useCatalogoCodigosDianModal(open);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={reglasContablesUi.dialogContent}>
        <DialogHeader>
          <DialogTitle>Códigos DIAN (tributos y retenciones)</DialogTitle>
          <DialogDescription className={reglasContablesUi.description}>
            Catálogo global del Anexo 20. Cada código define su lista DIAN y si suma (impuesto) o resta
            (retención) al total — las reglas contables lo heredan al seleccionarlo.
          </DialogDescription>
        </DialogHeader>
        <AyudaFlujo id="btn-ayuda-catalogocodigosdianmodal-1" tema="códigos DIAN" bloques={AYUDA_CODIGOS_DIAN} />

        <div className="space-y-4">
          <div className="flex justify-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void cargarOficiales()}
              disabled={submitting || loading}
            >
              <DownloadCloud className="mr-2 h-4 w-4" />
              Cargar códigos oficiales DIAN (Anexo 20)
            </Button>
          </div>

          {loading ? (
            <Precarga variante="seccion" mensaje="Cargando catálogo" />
          ) : items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No hay códigos registrados. Usa «Cargar códigos oficiales DIAN» para insertar los del Anexo 20,
              o registra manualmente los que necesites.
            </p>
          ) : (
            <div className="max-h-64 overflow-y-auto overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Lista</TableHead>
                    <TableHead>Efecto</TableHead>
                    <TableHead>Activo</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.codigo}>
                      <TableCell className="font-medium">{item.codigo}</TableCell>
                      <TableCell>{item.nombre}</TableCell>
                      <TableCell>{String(item.metadata?.lista ?? '-')}</TableCell>
                      <TableCell>{item.metadata?.chargeIndicator === false ? 'Resta (retención)' : 'Suma (impuesto)'}</TableCell>
                      <TableCell>
                        <Switch
                          checked={item.estado !== false}
                          onCheckedChange={() => void alternarEstado(item)}
                          disabled={submitting}
                        />
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => void eliminar(item)}
                          disabled={submitting}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <div className="space-y-3 rounded-md border p-4">
            <p className="text-sm font-semibold">Registrar código</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Código</Label>
                <Input
                  className={reglasContablesUi.input}
                  value={draft.codigo}
                  onChange={(e) => setDraft((p) => ({ ...p, codigo: e.target.value }))}
                  placeholder="Ej: 01"
                  disabled={submitting}
                />
              </div>
              <div className="space-y-2">
                <Label>Nombre</Label>
                <Input
                  className={reglasContablesUi.input}
                  value={draft.nombre}
                  onChange={(e) => setDraft((p) => ({ ...p, nombre: e.target.value }))}
                  placeholder="Ej: IVA"
                  disabled={submitting}
                />
              </div>
              <div className="space-y-2">
                <Label>Lista DIAN</Label>
                {listas.length > 0 ? (
                  <Select
                    value={draft.lista || undefined}
                    onValueChange={(v) => setDraft((p) => ({ ...p, lista: v }))}
                  >
                    <SelectTrigger className={reglasContablesUi.input}>
                      <SelectValue placeholder="Selecciona la lista" />
                    </SelectTrigger>
                    <SelectContent>
                      {listas.map((l) => (
                        <SelectItem key={l.codigo} value={l.codigo}>
                          {l.codigo} — {l.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    className={reglasContablesUi.input}
                    value={draft.lista}
                    onChange={(e) => setDraft((p) => ({ ...p, lista: e.target.value }))}
                    placeholder="Ej: 5 (impuestos) o 9 (retenciones)"
                    disabled={submitting}
                  />
                )}
              </div>
              <div className="space-y-2">
                <Label>Descripción</Label>
                <Input
                  className={reglasContablesUi.input}
                  value={draft.descripcion}
                  onChange={(e) => setDraft((p) => ({ ...p, descripcion: e.target.value }))}
                  disabled={submitting}
                />
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="catalogo-dian-charge"
                checked={draft.chargeIndicator}
                onCheckedChange={(c) => setDraft((p) => ({ ...p, chargeIndicator: c === true }))}
                disabled={submitting}
              />
              <Label htmlFor="catalogo-dian-charge" className="cursor-pointer font-normal">
                Suma al total (impuesto) — desmárcalo para retenciones (restan)
              </Label>
            </div>
            <Button
              type="button"
              className={reglasContablesUi.btnPrimary}
              onClick={() => void crear()}
              disabled={submitting || loading}
            >
              <Plus className="mr-2 h-4 w-4" />
              Registrar código DIAN
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
