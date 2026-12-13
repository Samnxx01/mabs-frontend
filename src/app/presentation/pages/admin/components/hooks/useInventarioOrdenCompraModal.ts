import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import inventarioService, { type InventarioOrdenCompra } from '@/app/services/inventarioService';
import { type BackendProducto } from '@/app/services/productosService';
import reglasContablesService from '@/app/services/reglasContablesService';
import { descuentoMontoLinea } from '@/app/presentation/pages/admin/utils/ordenCompraLineaCalculo';
import { mensajeErrorComprasInventario, mensajeExitoCrearOrden } from '../../inventario/inventarioComprasMensajes';
import { getOrdenCompraId } from '@/app/presentation/pages/admin/utils/ordenCompraIdUtils';
import { mensajeMotivoSinRegla, LineId, OcLineDraft, newLineId, calcTotalLinea, getProveedorId, InventarioOrdenCompraModalProps } from './inventarioOrdenCompraModalTipos';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de InventarioOrdenCompraModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useInventarioOrdenCompraModal(props: InventarioOrdenCompraModalProps) {
  const { open, onOpenChange, proveedores, bodegas, productos, onCreated, ordenEdicion = null, recepcionAutomatica = false, ambitosReglaImpuesto } = props;

  const bodegasActivas = useMemo(() => Array.from(
    new Map(
      bodegas
        .filter((b) => b.estado !== false && String(b.nombre || '').trim())
        .map((b) => [String(b.nombre).trim().toUpperCase(), b])
    ).values()
  ), [bodegas]);

  const productosConSku = useMemo(() => Array.from(
    new Map(
      productos
        .filter((p) => String(p.sku || '').trim())
        .map((p) => [String(p.sku).trim().toUpperCase(), p])
    ).values()
  ).sort((a, b) => String(a.sku).localeCompare(String(b.sku))), [productos]);


  const [numeroRemision, setNumeroRemision] = useState('');

  const [numeroFacturaElectronico, setNumeroFacturaElectronico] = useState('');

  const [concepto, setConcepto] = useState('');

  const [justificacion, setJustificacion] = useState('');

  const [proveedorId, setProveedorId] = useState('');

  const [lines, setLines] = useState<OcLineDraft[]>([]);

  const [enviando, setEnviando] = useState(false);

  const [importandoJson, setImportandoJson] = useState(false);

  const archivoJsonRef = useRef<HTMLInputElement>(null);

  const [siguienteNumeroOrden, setSiguienteNumeroOrden] = useState('');

  /**
   * El backend ignora todo % digitado a mano y recalcula desde la ReglaContable. Para que el
   * usuario no descubra el cambio recién en la orden guardada, el primer "Guardar orden" con
   * líneas manuales no envía: reemplaza los % por los de la regla, los muestra en pantalla y pide
   * confirmar. El segundo clic ya guarda. Se reinicia al abrir el modal y al cambiar de proveedor
   * (ambos invalidan las tarifas resueltas).
   */
  const [tarifaManualConfirmada, setTarifaManualConfirmada] = useState(false);


  const ordenEdicionId = getOrdenCompraId(ordenEdicion);

  const esEdicion = Boolean(ordenEdicionId);


  const importarOrdenesJson = async (event: React.ChangeEvent<HTMLInputElement>): Promise<void> => {
    const archivo = event.target.files?.[0];
    event.target.value = '';
    if (!archivo) return;
    if (!/\.(json|txt|xlsx)$/i.test(archivo.name)) {
      toast.error('Selecciona un archivo XLSX, JSON o TXT. Descarga la plantilla para ver la estructura.');
      return;
    }
    try {
      setImportandoJson(true);
      const resultado = await inventarioService.importarOrdenesCompraJson(archivo);
      for (const orden of resultado.ordenes) await onCreated(orden);
      toast.success(`${resultado.total} orden(es) importada(s) en estado de verificación.`);
      onOpenChange(false);
    } catch (error) {
      toast.error(mensajeErrorComprasInventario(error, 'No se pudo importar el archivo.'), {
        style: { whiteSpace: 'pre-line' },
        autoClose: 15000,
      });
    } finally {
      setImportandoJson(false);
    }
  };


  const descargarPlantilla = async (formato: 'xlsx' | 'json'): Promise<void> => {
    try {
      await inventarioService.descargarPlantillaImportacionOrdenes(formato);
    } catch (error) {
      toast.error(mensajeErrorComprasInventario(error, 'No se pudo descargar la plantilla.'));
    }
  };


  // Al abrir (o cambiar la orden en edición): reinicia el formulario durante el render (sin cascada desde el efecto).
  // `bodegasActivas` no es dependencia: un refresco por tiempo real borraba lo digitado.
  useAjustarAlCambiar([open, esEdicion, ordenEdicion, ordenEdicionId], () => {
    if (!open) return;
    setTarifaManualConfirmada(false);
    const b0 = bodegasActivas[0]?.nombre ?? '';
    if (esEdicion && ordenEdicion) {
      const oc = ordenEdicion;
      setNumeroRemision(oc.numeroRemision?.trim() || '');
      setNumeroFacturaElectronico(oc.numeroFacturaElectronico?.trim() || '');
      setConcepto(oc.concepto?.trim() || '');
      setJustificacion('');
      const itemLines = (oc.items || []).map((it) => ({
        id: newLineId(),
        sku: String(it.sku || ''),
        productoId: String(it.productoId || ''),
        nombreProducto: String(it.nombreProducto || ''),
        cantidad: String(it.cantidadOrdenada ?? 1),
        precioUnitario: String(it.costoUnitario ?? 0),
        descuento: String(
          (() => {
            const desc = Number(it.descuento || 0);
            if (desc > 0) return String(Math.round(desc));
            const base = Number(it.cantidadOrdenada || 0) * Number(it.costoUnitario || 0);
            const raw = Number(it.descuentoPorcentaje || 0);
            if (raw > 100) return String(Math.round(Math.min(raw, base)));
            if (raw > 0 && base > 0) return String(Math.round((base * raw) / 100));
            return '0';
          })()
        ),
        impuestoPorcentaje: String(
          it.impuestoPorcentaje ??
            (() => {
              const bruto = Number(it.cantidadOrdenada || 0) * Number(it.costoUnitario || 0);
              const dMonto = descuentoMontoLinea(bruto, {
                descuentoPorcentaje: it.descuentoPorcentaje,
                descuento: it.descuento,
              });
              const baseN = Math.max(0, bruto - dMonto);
              const imp = Number(it.impuestos || 0);
              return baseN > 0 && imp > 0 ? Math.round(((imp / baseN) * 100 + Number.EPSILON) * 100) / 100 : 0;
            })()
        ),
        codigoReglaImpuesto: it.codigoReglaImpuesto ?? null,
        baseCalculoImpuesto: null,
        montoFijoImpuesto: 0,
        motivoReglaImpuesto: null,
        bodega: String(it.bodega || b0),
      }));
      setLines(itemLines.length ? itemLines : [{ id: newLineId(), sku: '', productoId: '', nombreProducto: '', cantidad: '1', precioUnitario: '0', descuento: '0', impuestoPorcentaje: '0', codigoReglaImpuesto: null, baseCalculoImpuesto: null, montoFijoImpuesto: 0, motivoReglaImpuesto: null, bodega: b0 }]);
    } else {
      setNumeroRemision('');
      setNumeroFacturaElectronico('');
      setConcepto('');
      setJustificacion('');
      setProveedorId('');
      setLines([
        {
          id: newLineId(),
          sku: '',
          productoId: '',
          nombreProducto: '',
          cantidad: '1',
          precioUnitario: '0',
          descuento: '0',
          impuestoPorcentaje: '0',
          codigoReglaImpuesto: null,
          baseCalculoImpuesto: null,
          montoFijoImpuesto: 0,
          motivoReglaImpuesto: null,
          bodega: b0,
        },
      ]);
    }
  }, { incluirMontaje: true });


  // Las bodegas pueden llegar con el formulario ya abierto: solo se completan las líneas que aún no tienen.
  useAjustarAlCambiar([bodegasActivas], () => {
    const b0 = bodegasActivas[0]?.nombre;
    if (!open || !b0) return;
    setLines((prev) => (prev.some((l) => !l.bodega) ? prev.map((l) => (l.bodega ? l : { ...l, bodega: b0 })) : prev));
  });


  /** Resolver proveedor al editar cuando ya cargó el catálogo (no incluir `proveedores` en el efecto anterior: borraba la selección en «nueva orden» al refrescar la lista). */
  useAjustarAlCambiar([open, esEdicion, ordenEdicion, proveedores], () => {
    if (!open || !esEdicion || !ordenEdicion) return;
    const oc = ordenEdicion;
    const nitOc = String(oc.proveedor?.nit || '').trim().replace(/\s+/g, '');
    const prov =
      proveedores.find((p) => {
        const nitP = String(p.nit || '').trim().replace(/\s+/g, '');
        return nitP === nitOc || nitP.replace(/-\d+$/, '') === nitOc.replace(/-\d+$/, '');
      }) ||
      proveedores.find((p) => p.nombre === oc.proveedor?.nombre);
    setProveedorId(prov ? getProveedorId(prov) : '');
  }, { incluirMontaje: true });


  // Al abrir una orden nueva: limpia el consecutivo durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([open, esEdicion], () => { if (open && !esEdicion) setSiguienteNumeroOrden(''); }, { incluirMontaje: true });
  useEffect(() => {
    if (!open || esEdicion) return;

    let activo = true;

    inventarioService.obtenerSiguienteNumeroOrdenCompra()
      .then((data) => {
        if (activo) setSiguienteNumeroOrden(data?.numeroOrden || '');
      })
      .catch((error) => {
        console.error('Error consultando siguiente numero OC:', error);
        if (activo) setSiguienteNumeroOrden('');
      });

    return () => {
      activo = false;
    };
  }, [open, esEdicion]);


  const addLine = (): void => {
    const b0 = bodegasActivas[0]?.nombre ?? '';
    setLines((prev) => [
      ...prev,
      {
        id: newLineId(),
        sku: '',
        productoId: '',
        nombreProducto: '',
        cantidad: '1',
        precioUnitario: '0',
        descuento: '0',
        impuestoPorcentaje: '0',
        codigoReglaImpuesto: null,
        baseCalculoImpuesto: null,
        montoFijoImpuesto: 0,
        motivoReglaImpuesto: null,
        bodega: b0,
      },
    ]);
  };


  const removeLine = (id: LineId): void => {
    setLines((prev) => (prev.length <= 1 ? prev : prev.filter((l) => l.id !== id)));
  };


  const updateLine = (id: LineId, patch: Partial<Omit<OcLineDraft, 'id'>>): void => {
    setLines((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  };


  /**
   * Edición manual del "Imp. %": desliga la línea de su regla contable y anula la confirmación
   * previa, para que el guardado vuelva a mostrar qué tarifa se aplicará realmente.
   */
  const editarImpuestoManual = (id: LineId, valor: string): void => {
    setTarifaManualConfirmada(false);
    updateLine(id, {
      impuestoPorcentaje: valor,
      codigoReglaImpuesto: null,
      baseCalculoImpuesto: null,
      montoFijoImpuesto: 0,
      motivoReglaImpuesto: null,
    });
  };


  /** Proveedor elegido ahora mismo: la tarifa pedida para uno anterior que llegue tarde no se aplica. */
  const proveedorVigente = useRef(proveedorId);
  useEffect(() => { proveedorVigente.current = proveedorId; }, [proveedorId]);

  /**
   * Consulta la tarifa de IVA parametrizada en "Reglas contables" para compras y autocompleta el
   * campo "Imp. %" de la línea (junto con el código de la regla usada, para trazabilidad). Si el
   * usuario edita el % a mano, el código de regla se limpia; `restaurarTarifaParametrizada` vuelve
   * a llamar aquí para recuperarlo. Devuelve el resultado para que el llamador pueda avisar.
   * `_sku` y `_productoId` no intervienen: el backend resuelve la misma tarifa para todas las líneas
   * (ámbitos de compra y proveedor).
   */
  const aplicarTarifaImpuestoAutomatica = async (
    lineId: LineId,
    _sku: string,
    _productoId?: string,
    proveedorResolverId: string = proveedorId
  ): Promise<{ ok: boolean; tarifa: number; codigo: string | null; motivo: string | null }> => {
    if (!proveedorResolverId) {
      updateLine(lineId, {
        impuestoPorcentaje: '0',
        codigoReglaImpuesto: null,
        baseCalculoImpuesto: null,
        montoFijoImpuesto: 0,
        motivoReglaImpuesto: 'PROVEEDOR_NO_INFORMADO',
      });
      return { ok: false, tarifa: 0, codigo: null, motivo: 'PROVEEDOR_NO_INFORMADO' };
    }
    try {
      const resultadoTarifa = await reglasContablesService.obtenerTarifaAplicable({
        // Alcance parametrizable (config compras.ambitosReglaImpuesto); sin config es dinámico:
        // '*' = todas las reglas de IVA activas del tenant, sin filtrar por ámbito.
        aplicaEn: ambitosReglaImpuesto?.length ? ambitosReglaImpuesto.join(',') : '*',
        proveedorId: proveedorResolverId || undefined,
      });
      const { tarifa, codigo, montoFijo, baseCalculo, esGeneral, sinReglas, motivo } = resultadoTarifa;
      const sigueVigente = proveedorResolverId === proveedorVigente.current;
      const aplicarALinea: typeof updateLine = (idLinea, patch) => { if (sigueVigente) updateLine(idLinea, patch); };
      if (sinReglas || (esGeneral && !codigo)) {
        // Ninguna regla resuelve. El backend ya no acepta impuesto manual: bloqueará el guardado
        // con este mismo `motivo`, así que se conserva para mostrarlo en la línea.
        aplicarALinea(lineId, {
          codigoReglaImpuesto: null,
          baseCalculoImpuesto: null,
          montoFijoImpuesto: 0,
          motivoReglaImpuesto: motivo || 'SIN_REGLA_APLICABLE',
        });
        return { ok: false, tarifa: 0, codigo: null, motivo: motivo || 'SIN_REGLA_APLICABLE' };
      }
      // Regla activa del alcance: aplica su tarifa (la específica gana; la general es el
      // fallback del ámbito). El backend recalcula igual al guardar.
      aplicarALinea(lineId, {
        impuestoPorcentaje: String(tarifa ?? 0),
        codigoReglaImpuesto: codigo ?? null,
        baseCalculoImpuesto: baseCalculo ?? 'SUBTOTAL_COMERCIAL',
        montoFijoImpuesto: Number(montoFijo || 0),
        motivoReglaImpuesto: null,
      });
      return { ok: true, tarifa: Number(tarifa ?? 0), codigo: codigo ?? null, motivo: null };
    } catch (error) {
      console.error('Error resolviendo tarifa de IVA aplicable a la compra:', error);
      return { ok: false, tarifa: 0, codigo: null, motivo: 'ERROR_CONSULTA' };
    }
  };


  /**
   * Vuelve a tomar la tarifa parametrizada en una línea cuyo "Imp. %" fue editado a mano.
   * Solo toca los campos de impuesto: conserva cantidad, precio y descuento ya digitados
   * (a diferencia de re-seleccionar el SKU, que reescribe el precio con el del catálogo).
   */
  const restaurarTarifaParametrizada = async (lineId: LineId): Promise<void> => {
    const linea = lines.find((l) => l.id === lineId);
    if (!linea) return;
    const sku = String(linea.sku || '').trim();
    if (!sku) {
      toast.error('Selecciona primero el SKU de la línea.');
      return;
    }
    const resultado = await aplicarTarifaImpuestoAutomatica(lineId, sku, linea.productoId);
    if (resultado.ok) {
      toast.success(`Tarifa parametrizada aplicada a ${sku.toUpperCase()}: ${resultado.tarifa}% (regla ${resultado.codigo}).`);
      return;
    }
    toast.error(`No se pudo tomar la tarifa parametrizada para ${sku.toUpperCase()}. ${mensajeMotivoSinRegla(resultado.motivo)}`);
  };


  const cambiarProveedor = (id: string): void => {
    proveedorVigente.current = id;
    setProveedorId(id);
    // Cambiar de proveedor cambia la regla aplicable: la confirmación anterior ya no vale.
    setTarifaManualConfirmada(false);
    setLines((prev) => prev.map((linea) => linea.codigoReglaImpuesto
      ? { ...linea, impuestoPorcentaje: '0', codigoReglaImpuesto: null, baseCalculoImpuesto: null, montoFijoImpuesto: 0, motivoReglaImpuesto: null }
      : linea
    ));
    for (const linea of lines) {
      void aplicarTarifaImpuestoAutomatica(linea.id, linea.sku, linea.productoId, id);
    }
  };


  /**
   * Asigna el SKU (y su producto asociado) a una línea. Si el producto ya está en otra línea de la
   * orden, fusiona: suma la cantidad a la línea existente y descarta la línea actual (fusión de
   * duplicados por producto en la misma OC), en vez de dejar dos filas separadas.
   */
  const asignarProductoALinea = (lineId: LineId, skuRaw: string): void => {
    const sku = skuRaw.trim().toUpperCase();
    if (!sku) return;
    const prod = productosConSku.find((p) => String(p.sku).toUpperCase() === sku);
    const productoId = prod ? String(prod._id || prod.iud || '') : '';
    const currentLine = lines.find((l) => l.id === lineId);
    const existing = lines.find(
      (l) => l.id !== lineId && String(l.sku || '').trim().toUpperCase() === sku
    );

    if (existing && currentLine) {
      const cantidadActual = Number(currentLine.cantidad) || 0;
      const cantidadASumar = cantidadActual > 0 ? cantidadActual : 1;
      setLines((prev) => {
        const merged = prev.map((l) =>
          l.id === existing.id
            ? { ...l, cantidad: String((Number(l.cantidad) || 0) + cantidadASumar) }
            : l
        );
        const sinDuplicada = merged.filter((l) => l.id !== lineId);
        return sinDuplicada.length ? sinDuplicada : merged;
      });
      toast.info(`El producto ${sku} ya estaba en la orden; se sumó la cantidad a esa línea.`);
      return;
    }

    updateLine(lineId, {
      sku,
      productoId,
      nombreProducto: prod?.nombre ?? currentLine?.nombreProducto ?? '',
      precioUnitario: prod ? String(Math.max(0, Number(prod.precio) || 0)) : (currentLine?.precioUnitario ?? '0'),
    });
    void aplicarTarifaImpuestoAutomatica(lineId, sku, productoId);
  };


  const onSkuChange = (lineId: LineId, sku: string): void => {
    asignarProductoALinea(lineId, sku);
  };


  const filtrarProductosParaLinea = (linea: OcLineDraft): BackendProducto[] => {
    const termino = String(linea.sku || '').trim().toLocaleLowerCase('es');
    if (!termino) return productosConSku;
    return productosConSku.filter((producto) => {
      const sku = String(producto.sku || '').toLocaleLowerCase('es');
      const nombre = String(producto.nombre || '').toLocaleLowerCase('es');
      return sku.includes(termino) || nombre.includes(termino);
    });
  };


  const asignarProductoPorNombreALinea = (lineId: LineId, nombreRaw: string): void => {
    const nombre = nombreRaw.trim().toLocaleLowerCase('es');
    if (!nombre) return;
    const coincidencias = productosConSku.filter(
      (producto) => String(producto.nombre || '').trim().toLocaleLowerCase('es') === nombre,
    );
    if (coincidencias.length === 1) {
      asignarProductoALinea(lineId, String(coincidencias[0].sku || ''));
    }
  };


  const totalOrden = useMemo(() => lines.reduce((acc, l) => acc + calcTotalLinea(l), 0), [lines]);


  const guardar = async (): Promise<void> => {
    if (!proveedorId) {
      toast.error('Selecciona un proveedor.');
      return;
    }
    const prov = proveedores.find((p) => getProveedorId(p) === proveedorId);
    if (!prov) {
      toast.error('Proveedor no válido.');
      return;
    }
    const c = concepto.trim();
    const j = justificacion.trim();
    if (!esEdicion && !c) {
      toast.error('El concepto es obligatorio.');
      return;
    }
    if (esEdicion && !j) {
      toast.error('La justificación del cambio es obligatoria.');
      return;
    }
    const rem = numeroRemision.trim();
    const factura = numeroFacturaElectronico.trim();
    const tieneRem = rem.length > 0;
    const tieneFac = factura.length > 0;
    if (tieneRem && tieneFac) {
      toast.error('No puede usar número de remisión y factura electrónica en el mismo documento.');
      return;
    }
    if (!tieneRem && !tieneFac) {
      toast.error('Indica número de remisión o número de factura electrónico (uno solo).');
      return;
    }

    // Última puerta antes de enviar: el backend ignora todo % digitado a mano y recalcula desde la
    // ReglaContable. En el primer intento se resuelve la tarifa real, se pinta en pantalla (para que
    // el usuario vea subtotales y totales definitivos) y se pide confirmar; el segundo clic guarda.
    const lineasImpuestoManual = lines.filter(
      (l) => String(l.sku || '').trim() && !l.codigoReglaImpuesto && Number(l.impuestoPorcentaje) > 0
    );
    if (lineasImpuestoManual.length > 0 && !tarifaManualConfirmada) {
      const reemplazos: string[] = [];
      const fallidas: string[] = [];
      for (const linea of lineasImpuestoManual) {
        const skuLinea = String(linea.sku || '').trim().toUpperCase();
        const digitado = Number(linea.impuestoPorcentaje) || 0;
        const resultado = await aplicarTarifaImpuestoAutomatica(linea.id, skuLinea, linea.productoId);
        if (resultado.ok) reemplazos.push(`${skuLinea}: ${digitado}% → ${resultado.tarifa}% (${resultado.codigo})`);
        else fallidas.push(`${skuLinea}: ${mensajeMotivoSinRegla(resultado.motivo)}`);
      }
      // Sin regla activa el backend rechaza la orden; no tiene sentido pedir confirmación.
      if (fallidas.length > 0) {
        toast.error(`No hay regla contable de IVA aplicable. ${fallidas.join(' | ')}`);
        return;
      }
      setTarifaManualConfirmada(true);
      toast.warning(
        `El % digitado no se guarda: manda la regla contable. Se aplicó ${reemplazos.join(' | ')}. ` +
        'Revisa los totales y pulsa «Guardar orden» de nuevo para confirmar.'
      );
      return;
    }

    const items = lines
      .map((l) => {
        const sku = String(l.sku || '').trim().toUpperCase();
        const cant = Number(l.cantidad);
        const precio = Number(l.precioUnitario);
        const descuentoCop = Math.max(0, Math.round(Number(l.descuento) || 0));
        const impuestoPorcentaje = Number(l.impuestoPorcentaje) || 0;
        const bod = String(l.bodega || '').trim();
        return {
          sku,
          productoId: l.productoId || null,
          nombreProducto: String(l.nombreProducto || '').trim(),
          cantidadOrdenada: cant,
          costoUnitario: precio,
          descuento: descuentoCop,
          descuentoPorcentaje: 0,
          impuestoPorcentaje,
          codigoReglaImpuesto: l.codigoReglaImpuesto || null,
          bodega: bod,
        };
      })
      .filter((it) => it.sku && it.bodega && it.cantidadOrdenada > 0 && !Number.isNaN(it.costoUnitario) && it.costoUnitario >= 0);

    if (items.length === 0) {
      toast.error('Agrega al menos una línea con SKU, bodega, cantidad y precio válidos.');
      return;
    }

    try {
      setEnviando(true);
      let ordenResultado: InventarioOrdenCompra | undefined;
      if (esEdicion && ordenEdicionId) {
        ordenResultado = await inventarioService.actualizarOrdenCompra(ordenEdicionId, {
          justificacion: j,
          ...(tieneRem ? { numeroRemision: rem } : {}),
          ...(tieneFac ? { numeroFacturaElectronico: factura } : {}),
          proveedor: { id: proveedorId, nombre: prov.nombre.trim(), nit: prov.nit.trim() },
          items,
        });
        toast.success('Orden de compra actualizada.');
      } else {
        ordenResultado = await inventarioService.crearOrdenCompra({
          concepto: c,
          ...(tieneRem ? { numeroRemision: rem } : {}),
          ...(tieneFac ? { numeroFacturaElectronico: factura } : {}),
          proveedor: { id: proveedorId, nombre: prov.nombre.trim(), nit: prov.nit.trim() },
          items,
        });
        const estado = String(ordenResultado.estado || '').toUpperCase();
        toast.success(
          mensajeExitoCrearOrden(ordenResultado.numeroOrden, estado, recepcionAutomatica),
          { autoClose: 9000 },
        );
      }
      onOpenChange(false);
      await onCreated(ordenResultado);
    } catch (error) {
      console.error('Error creando orden de compra:', error);
      toast.error(mensajeErrorComprasInventario(error, 'No se pudo guardar la orden de compra.'));
    } finally {
      setEnviando(false);
    }
  };

  return {
    bodegasActivas,
    productosConSku,
    archivoJsonRef,
    esEdicion,
    importarOrdenesJson,
    descargarPlantilla,
    addLine,
    removeLine,
    updateLine,
    editarImpuestoManual,
    restaurarTarifaParametrizada,
    cambiarProveedor,
    asignarProductoALinea,
    onSkuChange,
    filtrarProductosParaLinea,
    asignarProductoPorNombreALinea,
    totalOrden,
    guardar,
    numeroRemision,
    setNumeroRemision,
    numeroFacturaElectronico,
    setNumeroFacturaElectronico,
    concepto,
    setConcepto,
    justificacion,
    setJustificacion,
    proveedorId,
    lines,
    enviando,
    importandoJson,
    siguienteNumeroOrden,
  };
}
