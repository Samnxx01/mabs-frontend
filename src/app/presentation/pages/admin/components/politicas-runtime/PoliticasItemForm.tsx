import React from 'react';
import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { siguienteOrdenCatalogo, labelCategoriaCatalogo } from '../../hooks/politicasRuntimePanelTipos';
import type { PoliticasRuntimePanelEstado } from '@/app/presentation/pages/admin/hooks/usePoliticasRuntimePanel';

/** Sección de políticas runtime (PoliticasItemForm); solo pinta con el estado que le entrega `usePoliticasRuntimePanel`. */
export function PoliticasItemForm({ estado }: { estado: PoliticasRuntimePanelEstado }): React.ReactElement | null {
  const { catalogoTiposBD, catalogoEfectosBD, catalogoReferenciasBD, catalogoComportamientosBD, motorSemanticasOpciones, guardarItem, itemDraft, setItemDraft, guardandoItem } = estado;
    if (!itemDraft) return null;

    if (itemDraft.categoria === 'SEMANTICA_MOTOR') {
      return (
        <div className="space-y-3 rounded-md border border-primary/40 bg-muted/30 p-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
              <p className="text-xs font-medium">
                {itemDraft.esNuevo ? 'Nueva' : 'Editar'} semantica del motor
              </p>
              <p className="text-[11px] text-muted-foreground">
                Define el vocabulario que el motor usa para evaluar reglas, efectos y comportamientos.
              </p>
            </div>
            <label className="flex items-center gap-2 rounded-md border border-primary/30 px-2 py-1 text-xs">
              <Checkbox
                checked={itemDraft.activo !== false}
                onCheckedChange={(checked) => setItemDraft({ ...itemDraft, activo: checked === true })}
              />
              Activa
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">Codigo semantica *</Label>
              <Input
                value={itemDraft.valor}
                disabled={!itemDraft.esNuevo}
                placeholder="EJ: BYPASS"
                onChange={(e) => setItemDraft({ ...itemDraft, valor: e.target.value.toUpperCase() })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Etiqueta</Label>
              <Input
                value={itemDraft.label}
                placeholder="Nombre visible"
                onChange={(e) => setItemDraft({ ...itemDraft, label: e.target.value })}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs">Descripcion</Label>
              <Input
                value={itemDraft.descripcion}
                placeholder="Ej: Permite saltar una validacion bajo condiciones controladas"
                onChange={(e) => setItemDraft({ ...itemDraft, descripcion: e.target.value })}
              />
              <p className="text-[10px] text-muted-foreground">
                Luego podras asociarla desde Comportamiento para que el motor la interprete de forma dinamica.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="button" size="sm" disabled={guardandoItem} onClick={() => void guardarItem()}>
              {guardandoItem ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Guardar
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setItemDraft(null)}>
              Cancelar
            </Button>
          </div>
        </div>
      );
    }

    if (itemDraft.categoria === 'COMPORTAMIENTO') {
      return (
        <div className="space-y-3 rounded-md border border-primary/40 bg-muted/30 p-3">
          <p className="text-xs font-medium">
            {itemDraft.esNuevo ? 'Nuevo' : 'Editar'} comportamiento en catálogo
          </p>
          <p className="text-[11px] text-muted-foreground">
            Nombre y etiqueta visibles. La semántica del motor define cómo se evalúa en reglas y motores (dinámico desde catálogo).
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs">Nombre</Label>
              <Input
                value={itemDraft.valor}
                disabled={!itemDraft.esNuevo}
                placeholder="EJ: BYPASS_REFERIDOS_VENTAS"
                onChange={(e) => setItemDraft({ ...itemDraft, valor: e.target.value.toUpperCase() })}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Etiqueta</Label>
              <Input
                value={itemDraft.label}
                placeholder="Nombre visible"
                onChange={(e) => setItemDraft({ ...itemDraft, label: e.target.value })}
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs">Semántica del motor *</Label>
              <Select
                value={itemDraft.motorSemantica || ''}
                onValueChange={(v) => setItemDraft({ ...itemDraft, motorSemantica: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="PERMITE · BLOQUEA · BYPASS · …" />
                </SelectTrigger>
                <SelectContent>
                  {motorSemanticasOpciones.map((sem) => (
                    <SelectItem key={sem} value={sem}>
                      {sem}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[10px] text-muted-foreground">
                Si el nombre contiene BYPASS, ALLOW, DENY, etc., la semántica se infiere al guardar. Puedes forzarla con el selector.
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button type="button" size="sm" disabled={guardandoItem} onClick={() => void guardarItem()}>
              {guardandoItem ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Guardar
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setItemDraft(null)}>
              Cancelar
            </Button>
          </div>
        </div>
      );
    }

    const esCodigo = itemDraft.categoria === 'CODIGO';
    const esEfecto = itemDraft.categoria === 'EFECTO';
    const esReferencia = itemDraft.categoria === 'REFERENCIA';
    // SEMANTICA_MOTOR ya se renderiz? en la rama anterior.
    const esSemanticaMotor = false;
    const tituloCategoria = labelCategoriaCatalogo(itemDraft.categoria);
    const placeholderValor = esEfecto
      ? 'EJ: ALLOW_SOLO_LECTURA'
      : esReferencia
        ? 'EJ: VENTAS'
        : esSemanticaMotor
          ? 'EJ: REQUIERE_SUSCRIPCION'
          : 'EJ: ACCION';
    const comportamientosActivos = catalogoComportamientosBD.filter((c) => c.activo !== false);
    return (
      <div className="space-y-3 rounded-md border border-primary/40 bg-muted/30 p-3">
        <p className="text-xs font-medium">
          {itemDraft.esNuevo ? 'Nuevo' : 'Editar'} {tituloCategoria} en catálogo
        </p>
        <p className="text-[11px] text-muted-foreground">
          Solo guarda este ítem de catálogo con los campos que completes abajo. No crea políticas runtime;
          para eso usa «Crear en scope JWT» en el formulario principal.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          {esCodigo ? <div className="flex items-center gap-2"><Checkbox checked={itemDraft.pagoMembresiaOpcional === true} onCheckedChange={value => setItemDraft({ ...itemDraft, pagoMembresiaOpcional: value === true })} /><Label>Pago de membresia opcional cuando su estado sea false</Label></div> : null}
          <div className="space-y-1">
            <Label className="text-xs">Valor (código)</Label>
            <Input
              value={itemDraft.valor}
              disabled={!itemDraft.esNuevo}
              placeholder={placeholderValor}
              onChange={(e) => setItemDraft({ ...itemDraft, valor: e.target.value.toUpperCase() })}
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Etiqueta</Label>
            <Input
              value={itemDraft.label}
              placeholder="Nombre visible"
              onChange={(e) => setItemDraft({ ...itemDraft, label: e.target.value })}
            />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label className="text-xs">Descripción</Label>
            <Input
              value={itemDraft.descripcion}
              placeholder="Para qué sirve"
              onChange={(e) => setItemDraft({ ...itemDraft, descripcion: e.target.value })}
            />
          </div>
          {esEfecto ? (
            <div className="space-y-1">
              <Label className="text-xs">Comportamiento</Label>
              <Select
                value={itemDraft.comportamiento || ''}
                onValueChange={(v) => setItemDraft({ ...itemDraft, comportamiento: v })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona comportamiento" />
                </SelectTrigger>
                <SelectContent>
                  {comportamientosActivos.map((c) => (
                    <SelectItem key={c.nombre} value={c.nombre}>
                      {c.etiqueta || c.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {comportamientosActivos.length === 0 ? (
                <p className="text-[11px] text-destructive">
                  No hay comportamientos en catálogo. Créalos en la pestaña «Comportamiento» primero.
                </p>
              ) : null}
            </div>
          ) : null}
          <div className="space-y-1">
            <Label className="text-xs">Estado</Label>
            <Select
              value={itemDraft.activo == null ? '' : itemDraft.activo ? 'true' : 'false'}
              onValueChange={(v) => setItemDraft({ ...itemDraft, activo: v === 'true' })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Opcional" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="true">Activo</SelectItem>
                <SelectItem value="false">Inactivo</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {!esSemanticaMotor ? (
            <div className="space-y-1">
              <Label className="text-xs">
                Orden
                {itemDraft.esNuevo ? (
                  <span className="ml-1 font-normal text-muted-foreground">
                    (secuencia {
                      itemDraft.categoria === 'TIPO'
                        ? 'tipos'
                        : itemDraft.categoria === 'EFECTO'
                          ? 'efectos'
                          : 'referencias'
                    })
                  </span>
                ) : null}
              </Label>
              <Input
                type="number"
                min={1}
                value={itemDraft.orden == null ? '' : String(itemDraft.orden)}
                placeholder={
                  itemDraft.esNuevo
                    ? String(siguienteOrdenCatalogo(
                      itemDraft.categoria,
                      catalogoTiposBD,
                      catalogoEfectosBD,
                      catalogoReferenciasBD,
                      catalogoComportamientosBD,
                    ))
                    : 'Opcional'
                }
                onChange={(e) => {
                  const raw = e.target.value.trim();
                  setItemDraft({
                    ...itemDraft,
                    orden: raw === '' ? undefined : Number(raw),
                  });
                }}
              />
            </div>
          ) : null}
        </div>
        {esEfecto ? (
          <p className="text-[11px] text-muted-foreground">
            «Comportamiento» se carga dinámicamente desde el catálogo (nombre + etiqueta).
          </p>
        ) : null}
        <div className="flex gap-2">
          <Button type="button" size="sm" disabled={guardandoItem} onClick={() => void guardarItem()}>
            {guardandoItem ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Guardar
          </Button>
          <Button type="button" size="sm" variant="outline" onClick={() => setItemDraft(null)}>
            Cancelar
          </Button>
        </div>
      </div>
    );
}
