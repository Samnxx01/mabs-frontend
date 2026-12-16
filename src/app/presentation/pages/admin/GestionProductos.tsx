import { useGestionProductosPantalla } from '@/app/hooks/productos/useGestionProductosVista';
import CategoriaImagenModal from "@/app/presentation/pages/admin/components/CategoriaImagenModal";
import ProductoImagenCardModal from "@/app/presentation/pages/admin/components/ProductoImagenCardModal";
import { contarImagenCategorias, contarImagenProductos } from "@/app/services/admin/gestionProductosVistaService";
import { lazy, Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CircleHelp } from "lucide-react";
const AlcanceReglasProductosModal = lazy(() => import('@/app/presentation/pages/admin/components/reglas-contables/AlcanceReglasProductosModal'));
const ConfigCatalogoProductosModal = lazy(() => import('@/app/presentation/pages/admin/components/ConfigCatalogoProductosModal'));
const ReglasContablesModal = lazy(() => import('@/app/presentation/pages/admin/components/ReglasContablesModal'));
const ReglasVentasModal = lazy(() => import('@/app/presentation/pages/admin/components/ReglasVentasModal'));
const VentaWompiSecuenciaModal = lazy(() => import('@/app/presentation/pages/admin/components/VentaWompiSecuenciaModal'));
import { GestionProductosListado } from './productos/GestionProductosListado';
import { GestionProductoDialogo } from './productos/GestionProductoDialogo';
import { GestionProductosCatalogosDialogos } from './productos/GestionProductosCatalogosDialogos';

export default function GestionProductos() {
  const modelo = useGestionProductosPantalla();
  const {
    vista,
    dialogos,
    openProductHelpDialog,
    setOpenProductHelpDialog,
    productos,
    categorias,
    openReglasVentasModal,
    setOpenReglasVentasModal,
    openCatalogoConfigModal,
    setOpenCatalogoConfigModal,
    imagenCardTarget,
    setImagenCardTarget,
    categoriaImagenTarget,
    setCategoriaImagenTarget,
    openVentaWompiSecuenciaModal,
    setOpenVentaWompiSecuenciaModal,
    openAlcanceReglasModal,
    setOpenAlcanceReglasModal,
    openReglasContablesModal,
    setOpenReglasContablesModal,
    setTiposReglaVentaRefreshKey,
    reloadLimitesCatalogo,
    loadData
  } = modelo;
  return (
    <div className="p-3 sm:p-4 md:p-6 lg:p-8">
      <GestionProductosListado modelo={modelo} />
      <TiemposWompiPanel dominio="productos" />

      <CategoriaImagenModal
        target={categoriaImagenTarget}
        {...contarImagenCategorias(categorias, categoriaImagenTarget?.entidad)}
        onClose={() => setCategoriaImagenTarget(null)}
        onSaved={vista.onImagenCategoriaGuardada}
      />

      <ProductoImagenCardModal
        target={imagenCardTarget}
        // Solo productos de venta (productoVentaRelacion): `productosCatalogo` trae también los SKU de inventario.
        {...contarImagenProductos(productos)}
        onClose={() => setImagenCardTarget(null)}
        onSaved={vista.onImagenProductoGuardada}
      />

      <GestionProductoDialogo modelo={modelo} />

      <Dialog open={openProductHelpDialog} onOpenChange={setOpenProductHelpDialog}>
        <DialogContent className="max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-none overflow-y-auto overscroll-contain p-3 sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100vw-2rem)] sm:p-6 lg:w-[min(672px,calc(100vw-3rem))]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CircleHelp className="h-5 w-5 text-primary" />
              Ayuda del formulario de productos
            </DialogTitle>
            <DialogDescription>
              Completa la información necesaria para publicar y vender un producto en el catálogo.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-2 text-sm sm:grid-cols-2">
            <div className="rounded-lg border p-3">
              <p className="font-medium">Identificación</p>
              <p className="mt-1 text-muted-foreground">Asigna el nombre y selecciona el producto con SKU y stock disponible.</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">Clasificación</p>
              <p className="mt-1 text-muted-foreground">Selecciona tipo, categoría y subcategoría para organizar el catálogo.</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">Precio y moneda</p>
              <p className="mt-1 text-muted-foreground">Define el precio, la moneda utilizada por el carrito y la unidad de medida.</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">Reglas del producto</p>
              <p className="mt-1 text-muted-foreground">Activa las reglas contables y de venta que deben calcularse al agregar el producto al carrito.</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">Imágenes</p>
              <p className="mt-1 text-muted-foreground">Agrega una URL principal o carga hasta cuatro archivos para presentar el producto.</p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="font-medium">Venta y visibilidad</p>
              <p className="mt-1 text-muted-foreground">“Maneja ventas” vincula el producto al flujo comercial y “Destacado” lo muestra en el inicio.</p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" onClick={() => setOpenProductHelpDialog(false)}>Entendido</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <GestionProductosCatalogosDialogos modelo={modelo} />

      <Suspense fallback={null}>
        {dialogos.reglasVentas && (
          <ReglasVentasModal
            open={openReglasVentasModal}
            onOpenChange={setOpenReglasVentasModal}
            onChanged={() => {
              setTiposReglaVentaRefreshKey((k) => k + 1);
              void loadData();
            }}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {dialogos.catalogo && (
          <ConfigCatalogoProductosModal
            open={openCatalogoConfigModal}
            onOpenChange={setOpenCatalogoConfigModal}
            onSaved={() => { void reloadLimitesCatalogo(); }}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {dialogos.secuencia && (
          <VentaWompiSecuenciaModal
            open={openVentaWompiSecuenciaModal}
            onOpenChange={setOpenVentaWompiSecuenciaModal}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {dialogos.alcance && (
          <AlcanceReglasProductosModal
            open={openAlcanceReglasModal}
            onOpenChange={setOpenAlcanceReglasModal}
            onSaved={() => { void loadData(); }}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {dialogos.reglasContables && (
          <ReglasContablesModal
            open={openReglasContablesModal}
            onOpenChange={setOpenReglasContablesModal}
            onReglasActualizadas={() => { void loadData(); }}
          />
        )}
      </Suspense>
    </div>
  );

}
import TiemposWompiPanel from '@/app/presentation/components/pagos/TiemposWompiPanel';
