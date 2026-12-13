import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import inventarioService, { type EstadoOrdenCompraConfig, type InventarioCausalAjuste, type InventarioTipoMovimiento } from '@/app/services/inventarioService';
import {
  agruparCausalesPorTipo,
  aplicarRelacionAEstados,
  errorRelacion,
  estadoId,
  estadosConIds,
  opcionesCausales,
  relacionesConEstadoActual,
} from '@/app/services/inventario/estadosOrdenCompraRelacion';
import { blankDraft, InventarioEstadoOrdenCompraConfigModalProps } from './inventarioEstadoOrdenCompraConfigModalTipos';
import { useAjustarAlCambiar } from '../../hooks/useAjustarAlCambiar';

/**
 * Estado, efectos y acciones de InventarioEstadoOrdenCompraConfigModal. Las llamadas HTTP van por los servicios;
 * el componente solo pinta con lo que devuelve este hook.
 */
export function useInventarioEstadoOrdenCompraConfigModal(props: InventarioEstadoOrdenCompraConfigModalProps) {
  const { open, onOpenChange, onSaved, dominio = 'ORDEN_COMPRA' } = props;

  const [rows, setRows] = useState<EstadoOrdenCompraConfig[]>([]);

  const [draft, setDraft] = useState<EstadoOrdenCompraConfig>(blankDraft());

  const [editCodigo, setEditCodigo] = useState<string | null>(null);

  const [saving, setSaving] = useState(false);

  const [tiposMovimiento, setTiposMovimiento] = useState<InventarioTipoMovimiento[]>([]);

  const [causales, setCausales] = useState<InventarioCausalAjuste[]>([]);

  const [tipoMovimientoId, setTipoMovimientoId] = useState('');

  const [codigosRelacionados, setCodigosRelacionados] = useState<Set<string>>(new Set());

  const [relacionOpen, setRelacionOpen] = useState(false);

  const [relacionDraft, setRelacionDraft] = useState<EstadoOrdenCompraConfig>(blankDraft());


  /** Las relaciones del tipo se aplican sobre el catálogo: no se piden hasta que este haya llegado. */
  const [catalogoCargado, setCatalogoCargado] = useState(false);

  // Al abrir (o cambiar de dominio): reinicia filas, borrador y edición durante el render (sin cascada desde el efecto).
  useAjustarAlCambiar([dominio, open], () => {
    setCatalogoCargado(false);
    if (open) { setRows([]); setDraft(blankDraft()); setEditCodigo(null); }
  }, { incluirMontaje: true });
  // Los estados marcados son los del tipo elegido: al cambiarlo no se arrastran (se guardarían en el nuevo).
  useAjustarAlCambiar([dominio, open, tipoMovimientoId], () => setCodigosRelacionados(new Set()));
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    Promise.all([
      inventarioService.listarTiposEstado(dominio, { soloActivos: false }),
      dominio === 'INVENTORY_LEDGER' ? inventarioService.listarTiposMovimientoAdmin() : Promise.resolve([]),
      dominio === 'INVENTORY_LEDGER'
        ? inventarioService.listarCausalesAjusteAdmin().then((data) => (
          data.length ? data : inventarioService.listarCausalesAjuste()
        )).catch(() => inventarioService.listarCausalesAjuste())
        : Promise.resolve([]),
    ])
      .then(([data, tipos, causalesData]) => {
        if (!cancelled) {
          setRows(data);
          setCatalogoCargado(true);
          setTiposMovimiento(tipos);
          setCausales(causalesData);
          setTipoMovimientoId((prev) => prev || String(tipos[0]?._id || tipos[0]?.iud || ''));
        }
      })
      .catch((error) => {
        console.error(error);
        toast.error('No se pudieron cargar los estados de orden de compra.');
      });
    return () => {
      cancelled = true;
    };
  }, [dominio, open]);


  useEffect(() => {
    if (!open || dominio !== 'INVENTORY_LEDGER' || !tipoMovimientoId || !catalogoCargado) return;
    let cancelled = false;
    inventarioService.listarEstadosTipoMovimiento(tipoMovimientoId).then((relaciones) => {
      if (cancelled) return;
      setCodigosRelacionados(new Set(relaciones.map((item) => (
        typeof item.tipoEstadoId === 'string' ? '' : item.tipoEstadoId.codigo
      )).filter(Boolean)));
      setRows((prev) => prev.map((estado) => {
        const relacion = relaciones.find((item) => estadoId(item.tipoEstadoId) === estadoId(estado));
        return relacion ? {
          ...estado,
          esEstadoInicial: relacion.esInicial,
          permiteEditarOrden: relacion.permiteEditar,
          permiteConfirmarOrden: relacion.permiteConfirmar,
          estadoDestinoConfirmacion: typeof relacion.estadoDestinoId === 'string'
            ? relacion.estadoDestinoId
            : relacion.estadoDestinoId?.codigo || '',
          aplicaKardex: relacion.aplicaKardex,
          generaComprobanteContable: relacion.generaComprobanteContable,
          causalIds: (relacion.causalIds || []).map((causal) => typeof causal === 'string' ? causal : String(causal._id || causal.iud || '')),
        } : { ...estado, esEstadoInicial: false, permiteEditarOrden: false, permiteConfirmarOrden: false, estadoDestinoConfirmacion: '', aplicaKardex: false, causalIds: [] };
      }));
    }).catch(() => toast.error('No se pudo cargar el flujo del tipo de movimiento.'));
    return () => { cancelled = true; };
  }, [dominio, open, tipoMovimientoId, catalogoCargado]);


  const codigosActivos = useMemo(
    () => rows.filter((r) => r.activo).map((r) => r.codigo),
    [rows],
  );

  // En INVENTORY_LEDGER se muestra todo el catálogo. La relación se identifica
  // por separado para que un tipo sin flujo configurado no parezca sin estados.
  const rowsVisibles = rows;


  const addOrUpdate = (): void => {
    const codigo = draft.codigo.trim().toUpperCase();
    const nombre = draft.nombre.trim();
    if (!codigo || !nombre) {
      toast.error('Código y nombre son obligatorios.');
      return;
    }
    const next: EstadoOrdenCompraConfig = {
      ...draft,
      codigo,
      nombre,
      descripcion: draft.descripcion?.trim() || '',
      orden: Math.max(0, Number(draft.orden) || 0),
      estadoDestinoConfirmacion: String(draft.estadoDestinoConfirmacion || '').trim().toUpperCase(),
    };
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.codigo === codigo);
      const merged = idx >= 0
        ? prev.map((r, i) => (i === idx ? { ...r, ...next } : r))
        : [...prev, next];
      if (next.esEstadoInicial) {
        return merged
          .map((r) => ({ ...r, esEstadoInicial: r.codigo === codigo }))
          .sort((a, b) => a.orden - b.orden || a.codigo.localeCompare(b.codigo));
      }
      return merged.sort((a, b) => a.orden - b.orden || a.codigo.localeCompare(b.codigo));
    });
    setDraft(blankDraft());
    setEditCodigo(null);
    if (dominio === 'INVENTORY_LEDGER') {
      setCodigosRelacionados((prev) => new Set(prev).add(codigo));
    }
  };


  const editRow = (row: EstadoOrdenCompraConfig): void => {
    setDraft({ ...row });
    setEditCodigo(row.codigo);
  };


  const removeRow = (codigo: string): void => {
    if (dominio === 'INVENTORY_LEDGER') {
      setCodigosRelacionados((prev) => {
        const next = new Set(prev);
        next.delete(codigo);
        return next;
      });
      return;
    }
    setRows((prev) => prev.map((r) => (
      r.codigo === codigo ? { ...r, activo: false, esEstadoInicial: false } : r
    )));
    if (editCodigo === codigo) {
      setDraft(blankDraft());
      setEditCodigo(null);
    }
  };


  const save = async (): Promise<void> => {
    const rowsFlujo = dominio === 'INVENTORY_LEDGER'
      ? rows.filter((row) => codigosRelacionados.has(row.codigo))
      : rows;
    if (!rowsFlujo.length) {
      toast.error('Agregue al menos un estado.');
      return;
    }
    if (rowsFlujo.filter((r) => r.activo).length === 0) {
      toast.error('Debe haber al menos un estado activo.');
      return;
    }
    if (dominio !== 'INVENTORY_LEDGER' && rowsFlujo.filter((r) => r.activo && r.esEstadoInicial).length !== 1) {
      toast.error('Debe haber exactamente un estado inicial activo.');
      return;
    }
    try {
      setSaving(true);
      const saved = await inventarioService.guardarTiposEstado(dominio, rows);
      if (dominio === 'INVENTORY_LEDGER') {
        if (!tipoMovimientoId) throw new Error('Seleccione un tipo de movimiento.');
        const activos = saved.filter((estado) => estado.activo && codigosRelacionados.has(estado.codigo));
        await inventarioService.guardarEstadosTipoMovimiento(tipoMovimientoId, activos.map((estado) => ({
          tipoEstadoId: estadoId(estado),
          causalIds: estado.causalIds || [],
          esInicial: estado.esEstadoInicial === true,
          permiteEditar: estado.permiteEditarOrden === true,
          permiteConfirmar: estado.permiteConfirmarOrden === true,
          estadoDestinoId: estadoId(activos.find((item) => item.codigo === estado.estadoDestinoConfirmacion)) || null,
          aplicaKardex: estado.aplicaKardex === true,
          generaComprobanteContable: estado.generaComprobanteContable === true,
          activo: true,
        })));
      }
      onSaved?.(saved);
      toast.success('Tipos de estado guardados.');
      onOpenChange(false);
    } catch (error) {
      toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  };

  /** Abre el diálogo de relación con un borrador en blanco. */
  const abrirRelacion = (): void => {
    setRelacionDraft(blankDraft());
    setRelacionOpen(true);
  };

  /** Carga en el borrador de relación el estado elegido del catálogo. */
  const seleccionarEstadoRelacion = (codigo: string): void => {
    const estado = rows.find((row) => row.codigo === codigo);
    if (estado) setRelacionDraft({ ...estado });
  };

  /** Guarda el catálogo y vincula el estado del borrador con el tipo de movimiento de cada causal. */
  const guardarRelacion = async (): Promise<void> => {
    const mensaje = errorRelacion(relacionDraft);
    if (mensaje) { toast.error(mensaje); return; }
    const nextRows = aplicarRelacionAEstados(rows, relacionDraft);
    const nextCodigos = new Set(codigosRelacionados).add(relacionDraft.codigo);
    try {
      setSaving(true);
      const catalogoGuardado = await inventarioService.guardarTiposEstado(dominio, nextRows);
      const rowsConIds = estadosConIds(catalogoGuardado, nextRows);
      const estadoActual = rowsConIds.find((estado) => estado.codigo === relacionDraft.codigo);
      if (!estadoActual || !estadoId(estadoActual)) throw new Error('No se pudo resolver el estado seleccionado.');
      const destino = relacionDraft.estadoDestinoConfirmacion
        ? rowsConIds.find((estado) => estado.codigo === relacionDraft.estadoDestinoConfirmacion)
        : null;
      const causalesPorTipo = agruparCausalesPorTipo(relacionDraft.causalIds || [], causales, tiposMovimiento);
      for (const [tipoIdCausal, causalIds] of causalesPorTipo) {
        const existentes = await inventarioService.listarEstadosTipoMovimiento(tipoIdCausal);
        await inventarioService.guardarEstadosTipoMovimiento(
          tipoIdCausal,
          relacionesConEstadoActual({ existentes, borrador: relacionDraft, estadoActual, destino, causalIds }),
        );
      }
      setRows(rowsConIds);
      setCodigosRelacionados(nextCodigos);
      setRelacionOpen(false);
      onSaved?.(rowsConIds);
      toast.success('Relación guardada y vinculada al tipo de movimiento.');
    } catch (error) {
      toast.error(error instanceof Error ? error.message.replace(/^\[\d+\]\s*/, '') : 'No se pudo guardar la relación.');
    } finally {
      setSaving(false);
    }
  };

  const tiposMovimientoActivos = tiposMovimiento.filter((tipo) => tipo.estado);
  const estadosActivos = rows.filter((row) => row.activo);
  const opcionesCausal = opcionesCausales(causales, tiposMovimiento, tipoMovimientoId);

  return {
    abrirRelacion,
    seleccionarEstadoRelacion,
    guardarRelacion,
    tiposMovimientoActivos,
    estadosActivos,
    opcionesCausal,
    codigosActivos,
    rowsVisibles,
    addOrUpdate,
    editRow,
    removeRow,
    save,
    draft,
    setDraft,
    editCodigo,
    saving,
    tipoMovimientoId,
    setTipoMovimientoId,
    codigosRelacionados,
    relacionOpen,
    setRelacionOpen,
    relacionDraft,
    setRelacionDraft,
  };
}
