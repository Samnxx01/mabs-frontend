import React, { useState } from 'react';
import { Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import ParametrizacionEstadoSistema from '../ParametrizacionEstadoSistema';
import { usePuedeConfigurarEstadoSistema } from '../hooks/usePuedeConfigurarEstadoSistema';

interface Props {
  /** Al cerrar, para que la pantalla tome el nuevo tiempo de validación. */
  onCerrar: () => void;
}

/** Botón «Configurar» del estado del sistema con la parametrización del vigilante en un diálogo. */
export default function ConfigurarEstadoSistema({ onCerrar }: Props): React.ReactElement | null {
  const puede = usePuedeConfigurarEstadoSistema();
  const [abierto, setAbierto] = useState(false);

  if (!puede) return null;

  const cambiar = (siguiente: boolean): void => {
    setAbierto(siguiente);
    if (!siguiente) onCerrar();
  };

  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setAbierto(true)}>
        <Settings className="mr-2 h-4 w-4" /> Configurar
      </Button>
      <Dialog open={abierto} onOpenChange={cambiar}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Configurar estado del sistema</DialogTitle>
            <DialogDescription>Tiempos del vigilante que valida los servicios.</DialogDescription>
          </DialogHeader>
          <ParametrizacionEstadoSistema />
        </DialogContent>
      </Dialog>
    </>
  );
}
