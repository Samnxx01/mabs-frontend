import React from 'react';
import { Badge } from '@/components/ui/badge';
import { estadoReglaVenta, type ReglaVenta, type TipoReglaVentaCatalogo } from '@/app/services/reglasVentasService';

interface Props {
  regla: Pick<ReglaVenta, 'tipo' | 'estado'>;
  tipos: TipoReglaVentaCatalogo[];
  className?: string;
}

/** Muestra si la regla y el tipo (catálogo) del que depende están activos; solo presentación. */
export default function EstadoReglaVentaBadges({ regla, tipos, className = '' }: Props): React.ReactElement {
  const estado = estadoReglaVenta(regla, tipos);
  return (
    <span className={`flex flex-wrap items-center gap-1 ${className}`}>
      <Badge variant={estado.reglaActiva ? 'default' : 'outline'}>{estado.reglaTexto}</Badge>
      <Badge variant={estado.tipoEstado === 'ACTIVO' ? 'default' : 'destructive'}
        title={estado.tipoEstado === 'ACTIVO' ? undefined : 'El carrito no calcula el precio mientras el tipo no esté activo y disponible para el propietario de la regla.'}>
        {estado.tipoTexto}
      </Badge>
    </span>
  );
}
