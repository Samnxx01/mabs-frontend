/**
 * Cómo se muestra el catálogo de tipos de pago al ajustar una vigencia. Regla pura: sin React ni HTTP.
 */
export interface TipoPagoCatalogo {
  codigo: string;
  nombre: string;
  estado?: boolean;
  duracionHoras?: number | null;
}

export interface OpcionTipoPago {
  codigo: string;
  etiqueta: string;
  /** false cuando el tipo no tiene duración: se ve en el catálogo, pero no sirve para calcular la vigencia. */
  disponible: boolean;
}

const horas = (tipo: TipoPagoCatalogo): number => {
  const valor = Number(tipo.duracionHoras);
  return valor > 0 ? valor : Number.POSITIVE_INFINITY;
};

export function tiposParaBeneficio(tipos: TipoPagoCatalogo[], describir: (horas: number) => string) {
  const duraciones = new Map(tipos.filter(t => t.estado !== false).map(t => [t.codigo, horas(t)]));
  return opcionesTipoPago(tipos, describir).map(opcion => {
    const duracion = duraciones.get(opcion.codigo) ?? Infinity;
    return { ...opcion, duracion, disponible: duracion >= 0.5 && duracion <= 87600 };
  });
}

/** Todos los tipos activos, de menor a mayor duración; los que no la tienen quedan al final. */
export function opcionesTipoPago(tipos: TipoPagoCatalogo[], describirDuracion: (horas: number) => string): OpcionTipoPago[] {
  return tipos
    .filter(tipo => tipo.estado !== false)
    .sort((a, b) => horas(a) - horas(b))
    .map(tipo => {
      const disponible = Number.isFinite(horas(tipo));
      return { codigo: tipo.codigo, disponible, etiqueta: `${tipo.nombre} · ${disponible ? describirDuracion(horas(tipo)) : 'sin duración'}` };
    });
}
