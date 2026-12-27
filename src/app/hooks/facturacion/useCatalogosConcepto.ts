/** Reglas contables activas y unidades de medida para el formulario de concepto (se piden al abrirlo). */
import { useEffect, useState } from 'react';
import reglasContablesService, { type ReglaContable } from '@/app/services/reglasContablesService';
import { inventarioCatalogosApi } from '@/app/services/inventario/inventarioCatalogosApi';
import { adminEntityId } from '@/app/utils/adminEntityId';
import { extractApiErrorMessage } from '@/app/utils/apiErrorMessage';

export interface CatalogosConcepto {
  reglas: ReglaContable[];
  unidades: Array<{ valor: string; etiqueta: string }>;
  cargando: boolean;
  error: string | null;
}

export function useCatalogosConcepto(): CatalogosConcepto {
  const [estado, setEstado] = useState<CatalogosConcepto>({ reglas: [], unidades: [], cargando: true, error: null });
  useEffect(() => {
    let activo = true;
    Promise.all([reglasContablesService.listarActivas(), inventarioCatalogosApi.listarUnidadesMedida()])
      .then(([reglas, unidades]) => {
        if (!activo) return;
        setEstado({
          reglas,
          unidades: unidades.map((u) => ({ valor: adminEntityId(u), etiqueta: `${u.codigo} · ${u.nombre}` })),
          cargando: false,
          error: null,
        });
      })
      .catch((e: unknown) => { if (activo) setEstado({ reglas: [], unidades: [], cargando: false, error: extractApiErrorMessage(e) }); });
    return () => { activo = false; };
  }, []);
  return estado;
}
