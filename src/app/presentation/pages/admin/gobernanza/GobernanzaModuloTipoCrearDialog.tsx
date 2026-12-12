import Precarga from '@/app/presentation/components/common/Precarga';
import React, { useState } from 'react';
import { Loader2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { GobernanzaModuloTipoApi } from './gobernanzaModuloApiTypes';
import { GOBERNANZA_MODULO_SECTION_NUEVA } from './gobernanzaModuloTipoDefaults';
import { useGobernanzaModuloTipoCrear } from './hooks/useGobernanzaModuloTipoCrear';

export type GobernanzaModuloTipoCrearDialogProps = {
  section?: string;
  formularioComponentHint?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (tipo: GobernanzaModuloTipoApi) => void;
};

export function GobernanzaModuloTipoCrearDialog({
  section: sectionProp = 'permisos',
  formularioComponentHint = null,
  open,
  onOpenChange,
  onCreated,
}: GobernanzaModuloTipoCrearDialogProps): React.ReactElement {
  const {
    hints, sections, sectionsLoading, nombre, setNombre, codigo, setCodigo, sectionModo, sectionExistente,
    sectionNueva, setSectionNueva, seleccionarSection, guardando, guardar,
  } = useGobernanzaModuloTipoCrear({ section: sectionProp, formularioComponentHint, open, onOpenChange, onCreated });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-h-[90dvh] max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nuevo tipo de formulario</DialogTitle>
          <DialogDescription>
            Elige una <span className="font-medium">section</span> ya creada en{' '}
            <code className="rounded bg-muted px-1 text-xs">gobernanzaModuloTipos</code> o define una
            nueva. El tipo queda asociado a esa section.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-1">
          <div className="space-y-1.5">
            <Label htmlFor="tipo-section">Section</Label>
            <Select
              value={sectionModo === 'nueva' ? GOBERNANZA_MODULO_SECTION_NUEVA : sectionExistente}
              onValueChange={seleccionarSection}
              disabled={sectionsLoading}
            >
              <SelectTrigger id="tipo-section" className="h-10">
                <SelectValue
                  placeholder={sectionsLoading ? <Precarga variante="linea" mensaje="Cargando sections" /> : 'Selecciona section'}
                />
              </SelectTrigger>
              <SelectContent>
                {sections.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
                <SelectItem value={GOBERNANZA_MODULO_SECTION_NUEVA}>
                  + Nueva section…
                </SelectItem>
              </SelectContent>
            </Select>
            {sectionModo === 'nueva' ? (
              <Input
                value={sectionNueva}
                onChange={(e) => setSectionNueva(e.target.value)}
                placeholder="Ej. permisos, reglas, mi-modulo"
                className="font-mono text-sm"
              />
            ) : null}
            {sectionsLoading ? (
              <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <Loader2 className="h-3 w-3 animate-spin" />
                Leyendo sections desde gobernanzaModuloTipos…
              </p>
            ) : sections.length ? (
              <p className="text-[11px] text-muted-foreground">
                {sections.length} section(s) en BD: {sections.join(', ')}
              </p>
            ) : (
              <p className="text-[11px] text-warning">
                No hay sections en BD aún. Usa «+ Nueva section…» para crear la primera.
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tipo-nombre">Nombre</Label>
            <Input
              id="tipo-nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Listar herencias"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tipo-codigo">Código (opcional)</Label>
            <Input
              id="tipo-codigo"
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder={hints.codigo || 'permisos-listar-herencias'}
              className="font-mono text-sm"
            />
          </div>
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button type="button" disabled={guardando || sectionsLoading} onClick={() => void guardar()}>
            {guardando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />}
            Crear tipo
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function GobernanzaModuloTipoCrearButton({
  section,
  formularioComponentHint,
  onCreated,
  disabled,
}: Omit<GobernanzaModuloTipoCrearDialogProps, 'open' | 'onOpenChange'> & {
  disabled?: boolean;
}): React.ReactElement {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="h-9 w-9 shrink-0"
        title="Crear tipo manualmente"
        disabled={disabled}
        onClick={() => setOpen(true)}
      >
        <Plus className="h-4 w-4" />
      </Button>
      <GobernanzaModuloTipoCrearDialog
        section={section}
        formularioComponentHint={formularioComponentHint}
        open={open}
        onOpenChange={setOpen}
        onCreated={onCreated}
      />
    </>
  );
}
