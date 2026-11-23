import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2 } from 'lucide-react';
import type { GestionRutasEstado } from '@/app/presentation/pages/admin/hooks/useGestionRutas';

type Props = Pick<GestionRutasEstado, 'normalizeNodeTypeCode' | 'filteredNodeTypeCodeOptions' | 'saveNodeTypeCode' | 'applyNodeTypeCode' | 'isNodeTypeCodeModalOpen' | 'setIsNodeTypeCodeModalOpen' | 'savingNodeTypeCode' | 'setCatalogoCodigoToDelete' | 'deletingCatalogoCodigo' | 'nodeTypeCodeDraft' | 'setNodeTypeCodeDraft' | 'savedNodeTypeCode' | 'setSavedNodeTypeCode' | 'perfilesCorporativos' | 'loadingPerfilesCorporativos' | 'selectedPerfilCorporativoId' | 'setSelectedPerfilCorporativoId' | 'catalogoCodigoOptions' | 'loadingCatalogoCodigo'>;

/** Sección de la pantalla Gestión de Rutas (CodigoTipoNodoDialog); solo pinta con el estado que le entrega `useGestionRutas`. */
export function CodigoTipoNodoDialog({ normalizeNodeTypeCode, filteredNodeTypeCodeOptions, saveNodeTypeCode, applyNodeTypeCode, isNodeTypeCodeModalOpen, setIsNodeTypeCodeModalOpen, savingNodeTypeCode, setCatalogoCodigoToDelete, deletingCatalogoCodigo, nodeTypeCodeDraft, setNodeTypeCodeDraft, savedNodeTypeCode, setSavedNodeTypeCode, perfilesCorporativos, loadingPerfilesCorporativos, selectedPerfilCorporativoId, setSelectedPerfilCorporativoId, catalogoCodigoOptions, loadingCatalogoCodigo }: Props) {
  return (
    <Dialog open={isNodeTypeCodeModalOpen} onOpenChange={setIsNodeTypeCodeModalOpen}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>Parametrizar codigo</DialogTitle>
          <DialogDescription>
            Define el codigo que luego sera consumido por el formulario segun el registro creado.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div className="space-y-2">
            <Label htmlFor="node-type-code-catalog">Codigo</Label>
            {loadingCatalogoCodigo ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Cargando catalogo...
              </div>
            ) : (
              <Select
                value={savedNodeTypeCode?.iud ?? (nodeTypeCodeDraft && !savedNodeTypeCode ? '__new__' : '__none__')}
                onValueChange={(v) => {
                  if (v === '__new__' || v === '__none__') {
                    setSavedNodeTypeCode(null);
                    setNodeTypeCodeDraft('');
                    return;
                  }
                  const found = filteredNodeTypeCodeOptions.find((c) => c.iud === v);
                  if (found) {
                    setSavedNodeTypeCode(found);
                    setNodeTypeCodeDraft(found.codigo);
                  }
                }}
              >
                <SelectTrigger id="node-type-code-catalog">
                  <SelectValue placeholder="Selecciona un codigo del catalogo" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— Seleccionar codigo —</SelectItem>
                  {filteredNodeTypeCodeOptions.map((c) => (
                    <SelectItem key={c.iud} value={c.iud}>
                      {c.codigo}
                    </SelectItem>
                  ))}
                  <SelectItem value="__new__">+ Nuevo codigo</SelectItem>
                </SelectContent>
              </Select>
            )}
            {!savedNodeTypeCode && (
              <Input
                value={nodeTypeCodeDraft}
                onChange={(e) => setNodeTypeCodeDraft(e.target.value)}
                placeholder="SUBFORMULARIO"
              />
            )}
          </div>
            <div className="space-y-2">
              <Label>Perfil corporativo</Label>
            {loadingPerfilesCorporativos ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Cargando perfiles...
              </div>
            ) : (
              <Select
                value={selectedPerfilCorporativoId || '__none__'}
                onValueChange={(v) => {
                  const nextValue = v === '__none__' ? '' : v;
                  setSelectedPerfilCorporativoId(nextValue);
                  if (nextValue) {
                    const firstMatch = catalogoCodigoOptions.find((item) =>
                      item.source === 'catalogo' || String(item.perfilCorporativoId || '') === nextValue
                    );
                    if (firstMatch) {
                      setSavedNodeTypeCode(firstMatch);
                      setNodeTypeCodeDraft(firstMatch.codigo);
                    } else {
                      setSavedNodeTypeCode(null);
                      setNodeTypeCodeDraft('');
                    }
                  }
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Sin perfil corporativo (scope global)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">Sin perfil corporativo (scope global)</SelectItem>
                  {perfilesCorporativos.map((p) => {
                    const id = String(p._id || p.iud || '');
                    const label = p.razon_social || p.titulo || `Perfil ...${id.slice(-6)}`;
                    const nit = p.nit_ruc_rtn ? ` — NIT: ${p.nit_ruc_rtn}` : '';
                    const inactivo = p.estado === false ? ' (inactivo)' : '';
                    return (
                      <SelectItem key={id} value={id}>
                        {`${label}${nit}${inactivo}`}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            )}
            <p className="text-xs text-muted-foreground">
              El codigo quedará asociado al perfil corporativo seleccionado en el catalogo.
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            Se normaliza en mayusculas y luego se consume por defecto cuando exista un unico registro del nivel.
          </p>
        </div>
        <DialogFooter className="flex-col gap-2 sm:flex-row sm:items-center sm:justify-between [&>button]:w-full sm:[&>button]:w-auto">
          {savedNodeTypeCode && savedNodeTypeCode.source === 'catalogo' ? (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={deletingCatalogoCodigo}
              onClick={() => setCatalogoCodigoToDelete(savedNodeTypeCode.iud)}
            >
              {deletingCatalogoCodigo ? 'Procesando...' : 'Eliminar del catálogo'}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex w-full flex-col-reverse gap-2 sm:w-auto sm:flex-row [&>button]:w-full sm:[&>button]:w-auto">
            <Button type="button" variant="outline" onClick={() => setIsNodeTypeCodeModalOpen(false)}>
              Cancelar
            </Button>
            {!savedNodeTypeCode && (
              <Button
                type="button"
                variant="outline"
                onClick={() => void saveNodeTypeCode()}
                disabled={savingNodeTypeCode || !normalizeNodeTypeCode(nodeTypeCodeDraft)}
              >
                {savingNodeTypeCode ? 'Guardando...' : 'Guardar codigo'}
              </Button>
            )}
            <Button
              type="button"
              onClick={applyNodeTypeCode}
              disabled={!savedNodeTypeCode}
            >
              Aplicar codigo
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
