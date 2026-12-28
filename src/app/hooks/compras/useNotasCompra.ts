/**
 * Hooks de la pantalla "Notas crédito/débito de compras" (§12.3 punto 2): lista, detalle con acciones, importar XML
 * (validando antes de registrar), nota de ajuste a documento soporte y resumen por factura.
 * Sin markup. `aplicar` y el registro de notas son contables: sin optimismo, con idempotencia en el service.
 * EN: Hooks for purchase notes (list, detail+actions, XML import with pre-validation, adjustment note, invoice summary).
 *
 * Hooks y services:
 * - useNotasCompra: listarNotas al montar y al cambiar filtros (debounce); obtenerDetalleNota en prefetch. Entrega data, error, cargando, filtros.
 * - useNotaCompra(id): obtenerDetalleNota cuando hay id; ejecutarAccionNota por acción. Entrega nota, transiciones, cargando, error, procesando, errorAccion.
 * - useResumenFactura(id): obtenerResumenFactura cuando hay factura. Entrega resumen, cargando, error.
 * - useImportarXmlNota: validarDocumentoRecibido (dianConfigService) e importarXmlNota por acción. useNotaAjuste: crearNotaAjuste por acción.
 * Limpieza: useConsultaCache libera la clave al desmontar; el prefetch y las acciones en curso no se cancelan.
 */
import { useCallback, useMemo, useRef, useState } from 'react';
import type { FilaCatalogo } from '@/app/services/compras/catalogosDevolucionService';
import {
  crearNotaAjuste, descargarSoporteNota, ejecutarAccionNota, modoNotaAjuste, importarXmlNota, listarNotas, obtenerDetalleNota, obtenerResumenFactura,
  type CrearNotaAjusteInput, type DetalleNota, type NotaFiltros, type PaginaNotas, type ResultadoImportacion, type ResumenFactura,
} from '@/app/services/compras/notaCompraService';
import { validarDocumentoRecibido, type ResultadoValidacionDocumento } from '@/app/services/compras/dianConfigService';
import { ErrorCompras, traducirErrorCompras } from '@/app/services/compras/erroresComprasService';
import { obtenerDevolucion, type DetalleDevolucion, type TransicionVista } from '@/app/services/compras/devolucionCompraService';
import { inventarioComprasApi } from '@/app/services/inventario/inventarioComprasApi';
import { armarItemsAjuste, lineasDeOrden, type EntradaLinea, type LineaOrden, type ModoCaptura } from '@/app/utils/compras/notaAjuste';
import { CLAVES_COMPRAS, claveFiltros, comprasCacheStore } from '@/app/stores/comprasCacheStore';
import { useConsultaCache } from './useConsultaCache';
import { useDebouncedValue } from './useDebouncedValue';

const LIMITE = 20;
const TTL_DETALLE_MS = 30_000;

/** Lista de notas con filtros en servidor y debounce de 300 ms. */
export function useNotasCompra() {
  const [filtros, setFiltros] = useState<NotaFiltros>({ page: 1, limit: LIMITE });
  const estables = useDebouncedValue(filtros);
  const clave = `${CLAVES_COMPRAS.notasLista}${claveFiltros({ ...estables })}`;
  const consulta = useConsultaCache<PaginaNotas>(clave, (s) => listarNotas(estables, s));
  const cambiarFiltro = useCallback((campo: keyof NotaFiltros, valor: string) => setFiltros((f) => ({ ...f, [campo]: valor, page: 1 })), []);
  const irAPagina = useCallback((page: number) => setFiltros((f) => ({ ...f, page: Math.max(1, page) })), []);
  const prefetchDetalle = useCallback((id: string) => {
    if (id) comprasCacheStore.cargar(`${CLAVES_COMPRAS.notaDetalle}${id}`, (s) => obtenerDetalleNota(id, s), { ttlMs: TTL_DETALLE_MS }).catch(() => undefined);
  }, []);
  return { ...consulta, filtros, cambiarFiltro, irAPagina, prefetchDetalle };
}

/** Detalle de una nota + acciones desde `transiciones`. @param id Id público (`''` = sin selección). */
export function useNotaCompra(id: string) {
  const clave = id ? `${CLAVES_COMPRAS.notaDetalle}${id}` : '';
  const consulta = useConsultaCache<DetalleNota>(clave, (s) => obtenerDetalleNota(id, s), { ttlMs: TTL_DETALLE_MS });
  const [procesando, setProcesando] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState<ErrorCompras | null>(null);

  /** Abre el archivo de soporte en otra pestaña. */
  const verSoporte = useCallback(async (): Promise<void> => {
    try {
      const url = URL.createObjectURL(await descargarSoporteNota(id));
      window.open(url, '_blank', 'noopener');
      setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) { setErrorAccion(traducirErrorCompras(e, 'No se pudo abrir el soporte de la nota.')); }
  }, [id]);

  /** Ejecuta una transición sin optimismo: bloquea hasta la respuesta e invalida detalle/lista/resúmenes. */
  const ejecutar = useCallback(async (t: TransicionVista): Promise<boolean> => {
    if (!id || procesando) return false;
    setProcesando(t.slug); setErrorAccion(null);
    try {
      await ejecutarAccionNota({ id, accion: t.accion });
      return true;
    } catch (e) {
      setErrorAccion(traducirErrorCompras(e));
      return false;
    } finally {
      comprasCacheStore.invalidar(clave);
      comprasCacheStore.invalidar(CLAVES_COMPRAS.notasLista);
      comprasCacheStore.invalidar(CLAVES_COMPRAS.notasResumen);
      setProcesando(null);
    }
  }, [id, procesando, clave]);

  return { nota: consulta.data?.nota, transiciones: consulta.data?.transiciones ?? [], cargando: consulta.cargando, error: consulta.error, verSoporte, procesando, errorAccion, ejecutar };
}

/** Resumen de compra por factura (valor original, notas, saldo neto). */
export function useResumenFactura(facturaProveedorId: string) {
  const clave = facturaProveedorId ? `${CLAVES_COMPRAS.notasResumen}${facturaProveedorId}` : '';
  const consulta = useConsultaCache<ResumenFactura>(clave, (s) => obtenerResumenFactura(facturaProveedorId, s));
  return { resumen: consulta.data, cargando: consulta.cargando, error: consulta.error };
}

/** Datos del formulario de importación. */
export interface ImportarXmlForm {
  xml: string;
  nombreArchivo: string;
  proveedorNit: string;
  tipoEsperado: 'NOTA_CREDITO' | 'NOTA_DEBITO' | 'NOTA';
  facturaProveedorId: string;
  conceptoCodigo: string;
  devolucionCompraId: string;
}

const FORM_IMPORTAR_VACIO: ImportarXmlForm = { xml: '', nombreArchivo: '', proveedorNit: '', tipoEsperado: 'NOTA', facturaProveedorId: '', conceptoCodigo: '', devolucionCompraId: '' };

/**
 * Importar XML en dos pasos: 1) validar sin registrar (`validar-documento`), 2) registrar. El registro solo se habilita
 * si la validación fue exitosa o el usuario decide continuar con una nota que quedará INCONSISTENTE.
 */
export function useImportarXmlNota(onImportada?: (resultado: ResultadoImportacion) => void) {
  const [form, setForm] = useState<ImportarXmlForm>(FORM_IMPORTAR_VACIO);
  const [validacion, setValidacion] = useState<ResultadoValidacionDocumento | null>(null);
  const [resultado, setResultado] = useState<ResultadoImportacion | null>(null);
  const [error, setError] = useState<ErrorCompras | null>(null);
  const [validando, setValidando] = useState(false);
  const [registrando, setRegistrando] = useState(false);

  /** Sube con cada cambio del formulario: la validación de una versión anterior que llegue tarde se descarta. */
  const revision = useRef(0);

  const cambiar = useCallback(<K extends keyof ImportarXmlForm>(campo: K, valor: ImportarXmlForm[K]) => {
    revision.current += 1;
    setForm((f) => ({ ...f, [campo]: valor }));
    // Cualquier cambio invalida la validación previa: lo validado debe ser lo que se registra.
    setValidacion(null);
  }, []);

  /** Lee el archivo XML elegido (solo texto, en el navegador). */
  const cargarArchivo = useCallback(async (archivo: File | null): Promise<void> => {
    if (!archivo) return;
    const xml = await archivo.text();
    revision.current += 1;
    setForm((f) => ({ ...f, xml, nombreArchivo: archivo.name }));
    setValidacion(null); setResultado(null); setError(null);
  }, []);

  const validar = useCallback(async (): Promise<void> => {
    if (!form.xml.trim() || !form.proveedorNit.trim()) { setError(new ErrorCompras('Cargue el XML e indique el NIT del proveedor.')); return; }
    setValidando(true); setError(null);
    const validada = revision.current;
    try {
      const respuesta = await validarDocumentoRecibido({ xml: form.xml, tipoEsperado: form.tipoEsperado, proveedorNit: form.proveedorNit.replace(/\D/g, '') });
      if (validada === revision.current) setValidacion(respuesta);
    } catch (e) { if (validada === revision.current) setError(traducirErrorCompras(e)); } finally { setValidando(false); }
  }, [form]);

  const registrar = useCallback(async (): Promise<void> => {
    setRegistrando(true); setError(null);
    try {
      const r = await importarXmlNota({
        xml: form.xml, facturaProveedorId: form.facturaProveedorId || undefined, conceptoCodigo: form.conceptoCodigo || undefined,
        devolucionCompraId: form.devolucionCompraId || undefined,
      });
      setResultado(r);
      comprasCacheStore.invalidar(CLAVES_COMPRAS.notasTodo);
      onImportada?.(r);
    } catch (e) { setError(traducirErrorCompras(e)); } finally { setRegistrando(false); }
  }, [form, onImportada]);

  const reiniciar = useCallback(() => { revision.current += 1; setForm(FORM_IMPORTAR_VACIO); setValidacion(null); setResultado(null); setError(null); }, []);
  return { form, cambiar, cargarArchivo, validacion, resultado, error, validando, registrando, validar, registrar, reiniciar };
}

/** Formulario de nota de ajuste a documento soporte (emisor EMPRESA; exige `ordenCompraId`). */
export function useNotaAjuste(onCreada?: (id: string) => void, conceptos: FilaCatalogo[] = []) {
  const [valores, setValores] = useState({ ordenCompraId: '', conceptoCodigo: '', valorGlobal: '', devolucionCompraId: '' });
  const [error, setError] = useState<ErrorCompras | null>(null);
  const [guardando, setGuardando] = useState(false);

  const cambiar = useCallback((campo: keyof typeof valores, valor: string) => setValores((v) => ({ ...v, [campo]: valor })), []);

  const concepto = conceptos.find((c) => c.datos.codigo === valores.conceptoCodigo);
  const modo = modoNotaAjuste(concepto);
  const idDevolucion = modo === 'DEVOLUCION' ? valores.devolucionCompraId : '';
  const devolucion = useConsultaCache<DetalleDevolucion>(
    idDevolucion ? `${CLAVES_COMPRAS.devolucionDetalle}${idDevolucion}` : '',
    (s) => obtenerDevolucion(idDevolucion, s),
    { ttlMs: TTL_DETALLE_MS },
  );
  const lineas = useMemo(() => (idDevolucion ? devolucion.data?.devolucion.items ?? [] : []), [idDevolucion, devolucion.data]);

  const captura: ModoCaptura | null = modo === 'PRECIO' || modo === 'FALTANTE' || modo === 'CANTIDAD' ? modo : null;
  const idOrden = captura ? valores.ordenCompraId : '';
  const orden = useConsultaCache<LineaOrden[]>(
    idOrden ? `${CLAVES_COMPRAS.notaLineasOrden}${idOrden}` : '',
    async () => lineasDeOrden((await inventarioComprasApi.obtenerOrdenCompra(idOrden)).items ?? []),
    { ttlMs: TTL_DETALLE_MS },
  );
  const lineasOrden = useMemo(() => (idOrden ? orden.data ?? [] : []), [idOrden, orden.data]);
  // Lo escrito se guarda junto a su orden: al cambiar de orden deja de aplicar.
  const [escrito, setEscrito] = useState<{ orden: string; lineas: Record<string, EntradaLinea> }>({ orden: '', lineas: {} });
  const entradas = useMemo(() => (escrito.orden === idOrden ? escrito.lineas : {}), [escrito, idOrden]);
  const cambiarLinea = useCallback((sku: string, campo: keyof EntradaLinea, valor: string) => setEscrito((e) => {
    const previas = e.orden === idOrden ? e.lineas : {};
    return { orden: idOrden, lineas: { ...previas, [sku]: { ...previas[sku], [campo]: valor } } };
  }), [idOrden]);
  const [soporte, setSoporte] = useState<File | null>(null);
  const requiereSoporte = concepto?.datos.requiereSoporte === true;

  const crear = useCallback(async (): Promise<void> => {
    if (!valores.ordenCompraId.trim() || !valores.conceptoCodigo.trim()) {
      setError(new ErrorCompras('Indique la orden de compra y el concepto.')); return;
    }
    if (modo === 'GLOBAL' && !(Number(valores.valorGlobal) > 0)) { setError(new ErrorCompras('Indique un valor mayor a 0.')); return; }
    if (modo === 'DEVOLUCION' && !lineas.length) { setError(new ErrorCompras('Elija la devolución de compra de la que salen los productos.')); return; }
    const armado = captura ? armarItemsAjuste(lineasOrden, entradas, captura, concepto?.datos.naturaleza === 'DEBITO' ? 'DEBITO' : 'CREDITO') : null;
    if (armado?.errores.length) { setError(new ErrorCompras(armado.errores.join(' '))); return; }
    if (requiereSoporte && !soporte) { setError(new ErrorCompras('Este concepto exige adjuntar un soporte (PNG, JPG o PDF).')); return; }
    setGuardando(true); setError(null);
    const payload: CrearNotaAjusteInput = {
      ordenCompraId: valores.ordenCompraId.trim(), conceptoCodigo: valores.conceptoCodigo.trim(),
      ...(modo === 'DEVOLUCION' ? { items: lineas.map((i) => ({ sku: i.sku, cantidad: i.cantidad, recepcionItemIndex: i.recepcionItemIndex })) } : {}),
      ...(armado ? { items: armado.items } : {}),
      ...(modo === 'GLOBAL' ? { valorGlobal: Number(valores.valorGlobal) } : {}),
      ...(soporte ? { soporte } : {}),
      devolucionCompraId: valores.devolucionCompraId.trim() || undefined,
    };
    try {
      const nota = await crearNotaAjuste(payload);
      comprasCacheStore.invalidar(CLAVES_COMPRAS.notasTodo);
      onCreada?.(nota.id);
    } catch (e) { setError(traducirErrorCompras(e)); } finally { setGuardando(false); }
  }, [valores, onCreada, modo, lineas, captura, lineasOrden, entradas, concepto, requiereSoporte, soporte]);

  return { valores, cambiar, error, guardando, crear, modo, lineas, cargandoLineas: (Boolean(idDevolucion) && devolucion.cargando) || (Boolean(idOrden) && orden.cargando),
    lineasOrden, entradas, cambiarLinea, errorLineas: orden.error?.message, requiereSoporte, setSoporte };
}
