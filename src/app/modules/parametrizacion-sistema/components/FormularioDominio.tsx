import React, { useState } from 'react';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { EdicionDominio } from '../hooks/useDominiosParametros';
import { BYPASS_OPCIONES, PREFIJO_PARAMETRO, type FormularioDominioDatos } from '../types/parametrizacion.types';

interface Props {
  edicion: EdicionDominio;
  ocupado: boolean;
  onCambiar: (cambios: Partial<FormularioDominioDatos>) => void;
  onGuardar: () => void;
  onCancelar: () => void;
}

/** Modal de alta y edición de una fila de apisdominios (dominio o URL parametrizada). */
export function FormularioDominio({ edicion, ocupado, onCambiar, onGuardar, onCancelar }: Props): React.ReactElement {
  const parametro = edicion.etiquetas.trim().toUpperCase().startsWith(PREFIJO_PARAMETRO);
  // El valor empieza oculto cada vez que se abre el modal.
  const [visible, setVisible] = useState(false);
  const alternarBypass = (opcion: string) => onCambiar({
    bypassDominios: edicion.bypassDominios.includes(opcion)
      ? edicion.bypassDominios.filter((item) => item !== opcion)
      : [...edicion.bypassDominios, opcion],
  });

  return (
    <Dialog open onOpenChange={(abierto) => { if (!abierto && !ocupado) onCancelar(); }}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{edicion.id ? 'Editar registro' : 'Nuevo registro'}</DialogTitle>
          <DialogDescription>
            {edicion.id ? 'Los cambios conservan el estado del registro.' : 'Se crea inactivo: actívalo después de guardarlo.'}
          </DialogDescription>
        </DialogHeader>
    <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); onGuardar(); }}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="param-etiqueta">Etiqueta</Label>
          <Input id="param-etiqueta" value={edicion.etiquetas} onChange={(e) => onCambiar({ etiquetas: e.target.value })} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="param-proveedor">Proveedor</Label>
          <Input id="param-proveedor" value={edicion.proovedor} onChange={(e) => onCambiar({ proovedor: e.target.value })} />
        </div>
      </div>
      <div className="space-y-1">
        <Label htmlFor="param-valor">{parametro ? 'Valor del parámetro' : 'Dominio o URL'}</Label>
        <div className="flex gap-2">
          <Input
            id="param-valor"
            type={visible ? 'text' : 'password'}
            autoComplete="new-password"
            autoFocus
            placeholder={edicion.oculto ? 'Valor oculto: escribe solo para reemplazarlo' : undefined}
            value={edicion.dominio} onChange={(e) => onCambiar({ dominio: e.target.value })} />
          <Button type="button" variant="outline" aria-pressed={visible} aria-label={visible ? 'Ocultar valor' : 'Mostrar valor'} onClick={() => setVisible((v) => !v)}>
            {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">Varios valores van separados por coma (salvo parámetros de una sola URL).</p>
      </div>
      {edicion.id && !parametro ? (
        <div className="space-y-1">
          <Label>Bypass de políticas</Label>
          <div className="flex flex-wrap gap-1.5">
            {BYPASS_OPCIONES.map((opcion) => (
              <Button
                key={opcion}
                type="button"
                size="sm"
                className="h-7 text-xs"
                variant={edicion.bypassDominios.includes(opcion) ? 'default' : 'outline'}
                aria-pressed={edicion.bypassDominios.includes(opcion)}
                onClick={() => alternarBypass(opcion)}
              >
                {opcion}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">Sin ninguno marcado, el motor los infiere al evaluar políticas.</p>
        </div>
      ) : null}
      <DialogFooter className="gap-2">
        <Button type="button" variant="outline" onClick={onCancelar} disabled={ocupado}>Cancelar</Button>
        <Button type="submit" disabled={ocupado}>
          {ocupado ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Guardar
        </Button>
      </DialogFooter>
    </form>
      </DialogContent>
    </Dialog>
  );
}
