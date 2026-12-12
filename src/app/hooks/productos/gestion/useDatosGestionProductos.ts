/** @module Datos de Gestion de Productos: listas del catalogo, su carga y la recarga por eventos de inventario. */
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { useInventarioRealtime } from "@/app/hooks/inventario/useInventarioRealtime";
import { ProductRow, mapProduct, stockKardexPorSku, tiposPersistidosUnicos } from "@/app/services/admin/gestionProductosDatosService";
import inventarioService, { type InventarioUnidadMedida, type MonedaCopOption } from "@/app/services/inventarioService";
import { mensajeErrorProducto } from "@/app/services/productos/mensajeErrorProducto";
import productosService, { type BackendCategoria, type BackendTipoProducto } from "@/app/services/productosService";
import reglasContablesService, { type ReglaContable } from "@/app/services/reglasContablesService";
import reglasVentasService, { type ReglaVenta } from "@/app/services/reglasVentasService";

/**
 * Listas que usa la pantalla y `loadData`, que pide 9 lecturas en paralelo al montar y tras un evento de inventario.
 * Si una falla (salvo reglas de venta y monedas) no se actualiza ninguna y se avisa con un toast.
 */
export function useDatosGestionProductos() {
    const [loading, setLoading] = useState(true);
    const [productos, setProductos] = useState<ProductRow[]>([]);
    const [productosCatalogo, setProductosCatalogo] = useState<ProductRow[]>([]);
    const [categorias, setCategorias] = useState<BackendCategoria[]>([]);
    const [tiposProducto, setTiposProducto] = useState<BackendTipoProducto[]>([]);
    const [unidadesMedida, setUnidadesMedida] = useState<InventarioUnidadMedida[]>([]);
    const [reglasContables, setReglasContables] = useState<ReglaContable[]>([]);
    const [reglasVentas, setReglasVentas] = useState<ReglaVenta[]>([]);
    const [monedasCop, setMonedasCop] = useState<MonedaCopOption[]>([]);
    const [stockKardex, setStockKardex] = useState<Record<string, number>>({});
    /** Recarga todas las listas. Devuelve `false` si la carga fallo. */
    const loadData = async (): Promise<boolean> => {
        try {
            setLoading(true);
            const [productosResp, productosCatalogoResp, categoriasResp, tiposResp, unidadesResp, stockActualResp, reglasResp, reglasVentasResult, monedasResp] = await Promise.all([
                productosService.listarProductosVentasAdmin(),
                productosService.listarProductosAdmin(),
                productosService.listarCategorias(),
                productosService.listarTiposProducto(),
                inventarioService.listarUnidadesMedida(),
                inventarioService.stockActual(),
                reglasContablesService.listarActivas({ alcance: 'PRODUCTOS' }),
                reglasVentasService.listarActivas().then((data) => ({ ok: true as const, data })).catch((error) => ({ ok: false as const, error })),
                inventarioService.listarMonedasCop().catch(() => [] as MonedaCopOption[]),
            ]);
            setProductos(productosResp.map(mapProduct));
            setProductosCatalogo(productosCatalogoResp.map(mapProduct));
            // Los tamaños guardados con el formato antiguo (alto/ancho) ya no aplican: categorías y
            // subcategorías son círculos con diámetro. Se descartan para no marcarlos como personalizados.
            setCategorias(categoriasResp.map((categoria) => (categoria.imagenCard?.diametroMovil != null && categoria.imagenCard?.diametroEscritorio != null
                ? categoria
                : { ...categoria, imagenCard: null })));
            setTiposProducto(tiposPersistidosUnicos(tiposResp));
            setUnidadesMedida(unidadesResp);
            setReglasContables(reglasResp);
            setMonedasCop(monedasResp);
            if (reglasVentasResult.ok) {
                setReglasVentas(reglasVentasResult.data);
            }
            else {
                setReglasVentas([]);
            }
            setStockKardex(stockKardexPorSku(stockActualResp));
            return true;
        }
        catch (error) {
            toast.error(mensajeErrorProducto(error, 'No se pudieron cargar los productos.'));
            return false;
        }
        finally {
            setLoading(false);
        }
    };
    useInventarioRealtime(async (evento) => {
        const scopes = new Set(evento.scopes || []);
        if (scopes.has('catalogos')
            || scopes.has('configuracion')
            || scopes.has('stock')
            || scopes.has('compras')
            || scopes.has('movimientos')) {
            await loadData();
        }
    });
    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect -- loadData es también la recarga pública y por tiempo real y marca loading al iniciar; al montar loading ya nace en true y la lectura debe arrancar aquí.
        void loadData();
    }, []);
    return {
        loading,
        productos,
        setProductos,
        productosCatalogo,
        setProductosCatalogo,
        categorias,
        setCategorias,
        tiposProducto,
        setTiposProducto,
        unidadesMedida,
        reglasContables,
        reglasVentas,
        monedasCop,
        stockKardex,
        loadData,
    };
}
