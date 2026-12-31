import { useEffect, useRef, useState } from 'react';
import carritoService, { type PedidoAprobado } from '@/app/services/carritoService';
import { reenviarTransmisionDian } from '@/app/services/dianService';
import {
  procesarEnSerie, puedeConstruir, puedeTransmitir, seleccionable, type ResultadoLote,
} from '@/app/utils/carrito/facturacionMasiva';
import { useAjustarAlCambiar } from './useAjustarAlCambiar';

export type AccionMasiva = 'construir' | 'transmitir';

interface Opciones {
  /** Página visible: la selección solo abarca estos pedidos. */
  pedidos: PedidoAprobado[];
  /** Al cambiar (página, tamaño, búsqueda) se limpia la selección. */
  reiniciarAl: readonly unknown[];
  iniciar: (id: string) => boolean;
  terminar: (id: string) => void;
  recargar: () => Promise<void>;
}

/** Selección de pedidos y ejecución por lote de construcción y transmisión de facturas electrónicas. */
export function useFacturacionMasiva({ pedidos, reiniciarAl, iniciar, terminar, recargar }: Opciones) {
  const [marcados, setMarcados] = useState<ReadonlySet<string>>(new Set());
  const [progreso, setProgreso] = useState<{ accion: AccionMasiva; procesados: number; total: number } | null>(null);
  const [resultado, setResultado] = useState<(ResultadoLote & { accion: AccionMasiva }) | null>(null);
  const ocupado = useRef(false);
  const detenido = useRef(false);

  useAjustarAlCambiar(reiniciarAl, () => { setMarcados(new Set()); setResultado(null); });
  // Salir de la pantalla detiene el lote: no quedan envíos sin nadie que vea el resultado.
  useEffect(() => () => { detenido.current = true; }, []);

  const disponibles = pedidos.filter(seleccionable);
  const seleccion = disponibles.filter((pedido) => marcados.has(pedido.id));

  const alternar = (id: string): void => setMarcados((previos) => {
    const siguientes = new Set(previos);
    if (siguientes.has(id)) siguientes.delete(id);
    else siguientes.add(id);
    return siguientes;
  });

  const alternarTodos = (): void => setMarcados(
    seleccion.length === disponibles.length ? new Set() : new Set(disponibles.map((pedido) => pedido.id)),
  );

  const acciones: Record<AccionMasiva, (pedido: PedidoAprobado) => Promise<'hecho' | 'omitido'>> = {
    construir: async (pedido) => {
      const respuesta = await carritoService.generarFacturaElectronicaPedido(pedido.id);
      return respuesta.creada === false ? 'omitido' : 'hecho';
    },
    transmitir: async (pedido) => {
      await reenviarTransmisionDian(pedido.facturaElectronica!.id);
      return 'hecho';
    },
  };

  const ejecutar = async (accion: AccionMasiva): Promise<void> => {
    if (ocupado.current) return;
    const lote = seleccion.filter(accion === 'construir' ? puedeConstruir : puedeTransmitir);
    if (!lote.length) return;
    ocupado.current = true;
    detenido.current = false;
    setResultado(null);
    setProgreso({ accion, procesados: 0, total: lote.length });
    try {
      const final = await procesarEnSerie(lote, async (pedido) => {
        // Si la fila ya tiene su botón individual en curso, no se repite la petición.
        if (!iniciar(pedido.id)) return 'omitido';
        try {
          return await acciones[accion](pedido);
        } finally {
          terminar(pedido.id);
        }
      }, {
        debeDetener: () => detenido.current,
        alAvanzar: (procesados) => setProgreso({ accion, procesados, total: lote.length }),
      });
      setResultado({ ...final, accion });
      setMarcados(new Set(final.fallidos.map((fallo) => fallo.id)));
      await recargar();
    } finally {
      ocupado.current = false;
      setProgreso(null);
    }
  };

  return {
    seleccionados: new Set(seleccion.map((pedido) => pedido.id)) as ReadonlySet<string>,
    totalSeleccionables: disponibles.length,
    porConstruir: seleccion.filter(puedeConstruir).length,
    porTransmitir: seleccion.filter(puedeTransmitir).length,
    progreso,
    resultado,
    alternar,
    alternarTodos,
    ejecutar,
    detener: (): void => { detenido.current = true; },
    cerrarResultado: (): void => setResultado(null),
  };
}

export type FacturacionMasivaEstado = ReturnType<typeof useFacturacionMasiva>;
