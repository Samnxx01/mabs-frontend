import React from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { type PoliticaRuntimeCatalogoItem, type PoliticaRuntimeComportamientoCatalogoItem } from '@/app/services/politicasRuntimeService';
import { resolverMotorSemanticaComportamientoUi } from '../../hooks/politicasRuntimePanelTipos';
import type { PoliticasRuntimePanelEstado } from '@/app/presentation/pages/admin/hooks/usePoliticasRuntimePanel';

/** Sección de políticas runtime (PoliticasCatalogoLista); solo pinta con el estado que le entrega `usePoliticasRuntimePanel`. */
export function PoliticasCatalogoLista({ estado }: { estado: PoliticasRuntimePanelEstado }): React.ReactElement | null {
  const { iniciarNuevoItem, editarItem, metaCatalogoTab, eliminarItem, setCodigo, setCaPoliticaId, setCatalogoTipoEfectoOpen, formOpen, setItemDraft, guardandoItem } = estado;
    const meta = metaCatalogoTab();
    if (!meta) return null;
    const { categoria, items, label } = meta;
    return (
      <div className="space-y-2">
        <p className="text-[11px] text-muted-foreground">
          Colección{' '}
          <code className="rounded bg-muted px-1 text-xs">
            {categoria === 'TIPO' ? 'catalogotipos'
              : categoria === 'EFECTO' ? 'catalogoefectos'
                : categoria === 'CODIGO' ? 'capoliticas' : categoria === 'REFERENCIA' ? 'catalogoreferencias'
                  : categoria === 'COMPORTAMIENTO' ? 'catalogocomportamientos'
                    : 'politicasruntimecatalogo'}
          </code>
          {categoria === 'REFERENCIA' ? ' → se usa como dominio de la política. Puede enlazarse a un Motor Evento.' : ''}
          {categoria === 'COMPORTAMIENTO' ? ' → nombre, etiqueta y semántica del motor (EFECTO enlaza aquí).' : ''}
          {categoria === 'SEMANTICA_MOTOR' ? ' → vocabulario dinámico que el motor evalúa. Alimenta el selector de semántica en Comportamiento.' : ''}
          {categoria !== 'REFERENCIA' && categoria !== 'COMPORTAMIENTO' && categoria !== 'SEMANTICA_MOTOR' ? '.' : ''}
        </p>
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => iniciarNuevoItem(categoria)}
          >
            <Plus className="mr-1 h-3 w-3" />
            {categoria === 'SEMANTICA_MOTOR' ? 'Nueva semantica' : `Nuevo ${label}`}
          </Button>
        </div>
        <ScrollArea className="h-64 rounded border p-2">
          <div className="space-y-2">
            {items.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                {categoria === 'SEMANTICA_MOTOR'
                  ? 'Sin registros. Crea una semantica personalizada.'
                  : `Sin registros. Crea el primero con «Nuevo ${label}».`}
              </p>
            ) : null}
            {items.map((item) => {
              const itemKey = 'nombre' in item ? item.nombre : item.valor;
              const compItem = categoria === 'COMPORTAMIENTO'
                ? (item as PoliticaRuntimeComportamientoCatalogoItem)
                : null;
              const catalogItem = categoria !== 'COMPORTAMIENTO'
                ? (item as PoliticaRuntimeCatalogoItem)
                : null;
              return (
              <div key={itemKey} className="flex items-center justify-between gap-2 rounded border p-2 text-xs">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {compItem ? (
                      <>
                        <Badge variant="outline">{compItem.nombre}</Badge>
                        <span className="text-muted-foreground">{compItem.etiqueta}</span>
                        {(() => {
                          const motor = resolverMotorSemanticaComportamientoUi(compItem);
                          if (!motor) {
                            return <Badge variant="destructive">sin motor</Badge>;
                          }
                          const inferido = !String(compItem.motorSemantica || '').trim();
                          return (
                            <Badge variant={inferido ? 'outline' : 'secondary'} title={inferido ? 'Inferido desde nombre/etiqueta' : undefined}>
                              {motor}{inferido ? ' · auto' : ''}
                            </Badge>
                          );
                        })()}
                      </>
                    ) : (
                      <>
                        <Badge variant="outline">{catalogItem?.valor}</Badge>
                        {categoria === 'EFECTO' ? (
                          <Badge variant="secondary">{catalogItem?.comportamiento || '—'}</Badge>
                        ) : null}
                        {catalogItem && !catalogItem.activo ? <Badge variant="secondary">inactivo</Badge> : null}
                        {catalogItem?.protegido ? <Badge variant="secondary">sistema</Badge> : null}
                      </>
                    )}
                  </div>
                  {catalogItem && (catalogItem.label || catalogItem.descripcion) ? (
                    <p className="mt-1 text-muted-foreground">
                      {catalogItem.label}{catalogItem.descripcion ? ` · ${catalogItem.descripcion}` : ''}
                    </p>
                  ) : null}
                </div>
                <div className="flex items-center gap-1">
                  {categoria === 'CODIGO' && formOpen && catalogItem?.activo !== false ? <Button type="button" size="sm" onClick={() => { setCodigo(itemKey); setCaPoliticaId(catalogItem?.id || ''); setCatalogoTipoEfectoOpen(false); setItemDraft(null); }}>Vincular</Button> : null}
                  <Button type="button" size="sm" variant="outline" onClick={() => editarItem(categoria, item)}>
                    <Pencil className="mr-1 h-3 w-3" />
                    Editar
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={(catalogItem?.protegido ?? compItem?.protegido) || guardandoItem}
                    onClick={() => void eliminarItem(categoria, itemKey)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            );
            })}
          </div>
        </ScrollArea>
      </div>
    );
}
