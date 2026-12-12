/**
 * @module
 * Estado, efectos y acciones de DashboardVenta (comisión por origen, Pipeline B), movidos tal cual desde el componente.
 * Cálculos puros en services/comisiones/nivelesPipelineB; HTTP en dashboardVentaService.
 */
import { useEffect, useMemo, useState } from 'react';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import { toast } from 'react-toastify';
import dashboardVentaService, { type PipelineBOriginConfig } from '@/app/services/dashboardVentaService';
import type { BackendProducto } from '@/app/services/productosService';
import {
    actualizarNivel,
    idConfiguracion,
    makeLevel,
    mapaConfiguraciones,
    normalizeLevels,
    resumenPipelineB,
    type EditableLevel,
} from '@/app/services/comisiones/nivelesPipelineB';

/** Carga productos y configuraciones, y gobierna la edición de niveles del producto elegido. */
export function useDashboardVenta() {
    const [productos, setProductos] = useState<BackendProducto[]>([]);
    const [configs, setConfigs] = useState<PipelineBOriginConfig[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [selectedProductoId, setSelectedProductoId] = useState<string>('');
    const [editingConfigId, setEditingConfigId] = useState<string | null>(null);
    const [levels, setLevels] = useState<EditableLevel[]>([
        makeLevel({ gen: 1, percent: 10 }),
        makeLevel({ gen: 2, percent: 3 }),
    ]);

    /** Lee productos y configuraciones; no marca `loading` al inicio (nace en true), así que es seguro desde el efecto de montaje. */
    const leerDatos = async (): Promise<void> => {
        try {
            const [productosResp, configsResp] = await Promise.all([
                dashboardVentaService.listarProductos(),
                dashboardVentaService.listarConfiguraciones(),
            ]);
            setProductos(productosResp);
            setConfigs(configsResp);
        } catch (error: unknown) {
            toast.error((error as { message?: string } | null)?.message || 'No se pudo cargar DashboardVenta.');
        } finally {
            setLoading(false);
        }
    };

    /** Recarga completa: marca `loading` y vuelve a leer. */
    const loadData = async (): Promise<void> => {
        setLoading(true);
        await leerDatos();
    };

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- Falso positivo del analizador: la función invocada no escribe estado antes de su primer await (el estado previo lo marca el ajuste en render o el estado inicial); la lectura debe arrancar aquí.
        void leerDatos();
    }, []);

    const configMap = useMemo(() => mapaConfiguraciones(configs), [configs]);

    const selectedProducto = useMemo(
        () => productos.find((producto) => producto.iud === selectedProductoId) ?? null,
        [productos, selectedProductoId]
    );

    const selectedConfig = useMemo(
        () => (selectedProductoId ? configMap.get(selectedProductoId) ?? null : null),
        [configMap, selectedProductoId]
    );

    // Al cambiar la configuración elegida se reinician la edición y los niveles durante el render.
    useAjustarAlCambiar([selectedConfig], () => {
        if (!selectedConfig) {
            setEditingConfigId(null);
            return;
        }

        setEditingConfigId(idConfiguracion(selectedConfig));
        setLevels(
            selectedConfig.levels.length
                ? selectedConfig.levels.map((level) => makeLevel(level))
                : [makeLevel({ gen: 1, percent: 10 })]
        );
    });

    const productosConfigurados = useMemo(
        () => productos.filter((producto) => producto.iud !== undefined && configMap.has(producto.iud)),
        [configMap, productos]
    );

    const resumen = useMemo(
        () => resumenPipelineB(configs, productos.length, productosConfigurados.length),
        [configs, productos.length, productosConfigurados.length]
    );

    const onSelectProducto = (productoId: string): void => {
        setSelectedProductoId(productoId);
        const config = configMap.get(productoId);

        if (!config) {
            setEditingConfigId(null);
            setLevels([
                makeLevel({ gen: 1, percent: 10 }),
                makeLevel({ gen: 2, percent: 3 }),
            ]);
            return;
        }

        setEditingConfigId(idConfiguracion(config));
        setLevels(config.levels.map((level) => makeLevel(level)));
    };

    const addLevel = (): void => {
        setLevels((prev) => [...prev, makeLevel({ gen: prev.length + 1, percent: 0 })]);
    };

    const removeLevel = (key: string): void => {
        setLevels((prev) => prev.filter((level) => level.key !== key));
    };

    const updateLevel = (key: string, field: 'gen' | 'percent', value: string): void => {
        setLevels((prev) => actualizarNivel(prev, key, field, value));
    };

    const handleGuardar = async (): Promise<void> => {
        if (!selectedProductoId) {
            toast.error('Selecciona un producto para configurar el Pipeline B.');
            return;
        }

        const normalizedLevels = normalizeLevels(levels);
        if (!normalizedLevels.length) {
            toast.error('Debes configurar al menos un nivel válido.');
            return;
        }

        setSaving(true);
        try {
            await dashboardVentaService.guardarNivelesOrigen({
                originType: 'producto',
                originId: selectedProductoId,
                levels: normalizedLevels,
                estado: true,
            });
            toast.success(
                editingConfigId
                    ? 'Configuración del Pipeline B actualizada.'
                    : 'Configuración del Pipeline B creada.',
            );

            await loadData();
        } catch (error: unknown) {
            toast.error((error as { message?: string } | null)?.message || 'No se pudo guardar la configuración.');
        } finally {
            setSaving(false);
        }
    };

    return {
        productos,
        configs,
        loading,
        saving,
        selectedProductoId,
        editingConfigId,
        levels,
        loadData,
        configMap,
        selectedProducto,
        selectedConfig,
        productosConfigurados,
        resumen,
        onSelectProducto,
        addLevel,
        removeLevel,
        updateLevel,
        handleGuardar,
    };
}
