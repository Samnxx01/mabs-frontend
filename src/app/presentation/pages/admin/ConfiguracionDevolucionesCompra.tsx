/**
 * Pantalla "Configuración de devoluciones de compra" (§12.3 punto 3): estados y transiciones (editor de flujo),
 * motivos, tipos, reglas de aprobación, políticas y configuración general. Cada pestaña se monta solo al abrirse
 * (Radix desmonta las inactivas), así sus datos se piden de forma diferida. Página delgada: hooks + vistas.
 * EN: Returns configuration screen.
 *
 * Capas y carga:
 * - Cómo se carga la pantalla: lazy, por nombre de archivo (router/componentRegistry.ts). Las vistas no son lazy.
 * - Componente → hook (hooks/compras/useCatalogosDevolucion.ts, useComprasRealtime.ts) → service
 *   (services/compras/catalogosDevolucionService.ts) → cliente HTTP (services/api#apiFetch). La página además importa del service los
 *   descriptores de catálogo y convierte las filas de estados en opciones del formulario.
 * - Orden de peticiones: solo se monta la pestaña abierta. Cada pestaña de catálogo pide su catálogo y el de estados en paralelo (misma
 *   clave de caché en la pestaña Estados); transiciones pide transiciones y DESPUÉS estados para enriquecer. General: obtenerConfigGeneral.
 * - Recarga: caché por catálogo (TTL 10 min), invalidada tras guardar/activar/sembrar y por socket. Sin paginación. Activar es optimista.
 */
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCatalogoDevolucionCrud, useConfigGeneralDevolucion, useOpcionesProveedores } from '@/app/hooks/compras/useCatalogosDevolucion';
import { useComprasRealtime } from '@/app/hooks/compras/useComprasRealtime';
import { CatalogoCrudView } from '@/app/presentation/components/compras/CatalogoCrudView';
import { ConfigGeneralDevolucionView } from '@/app/presentation/components/compras/ConfigGeneralDevolucionView';
import { EncabezadoPantalla } from '@/app/presentation/components/compras/CompraUi';
import { CATALOGOS_DEVOLUCION, ORDEN_CATALOGOS, enriquecerPoliticas, type RecursoCatalogo } from '@/app/services/compras/catalogosDevolucionService';

function TabCatalogo({ recurso }: { recurso: RecursoCatalogo }): React.ReactElement {
  const d = CATALOGOS_DEVOLUCION[recurso];
  const crud = useCatalogoDevolucionCrud(recurso);
  // Las transiciones eligen origen/destino entre los estados (misma caché que la pestaña Estados).
  const estados = useCatalogoDevolucionCrud('estados');
  const opcionesEstado = estados.filas.map((e) => ({ valor: e.id, etiqueta: String(e.datos.codigo ?? e.datos.nombre ?? e.id) }));
  return (
    <CatalogoCrudView
      titulo={d.titulo} descripcion={d.descripcion} columnas={d.columnas} campos={d.campos} filas={crud.filas}
      opcionesEstado={opcionesEstado} cargando={crud.cargando} guardando={crud.guardando}
      error={(crud.error ?? crud.errorCarga)?.message} onGuardar={crud.guardar} onAlternarActivo={(f) => void crud.alternarActivo(f)}
      onReintentar={() => void crud.recargar()}
    />
  );
}

/** Políticas: los proveedores y sus tipos solo se piden al abrir esta pestaña. */
function TabPoliticas(): React.ReactElement {
  const d = CATALOGOS_DEVOLUCION.politicas;
  const crud = useCatalogoDevolucionCrud('politicas');
  const opciones = useOpcionesProveedores();
  return (
    <CatalogoCrudView
      titulo={d.titulo} descripcion={d.descripcion} columnas={d.columnas} campos={d.campos}
      filas={enriquecerPoliticas(crud.filas, opciones.proveedores, opciones.tipos)}
      opcionesProveedor={opciones.proveedores} opcionesTipoProveedor={opciones.tipos}
      cargando={crud.cargando || opciones.cargando} guardando={crud.guardando}
      error={(crud.error ?? crud.errorCarga ?? opciones.error)?.message} onGuardar={crud.guardar} onAlternarActivo={(f) => void crud.alternarActivo(f)}
      onReintentar={() => { void crud.recargar(); void opciones.recargar(); }}
    />
  );
}

function TabGeneral(): React.ReactElement {
  const g = useConfigGeneralDevolucion();
  return (
    <ConfigGeneralDevolucionView
      config={g.config} cargando={g.cargando} guardando={g.guardando} error={(g.error ?? g.errorCarga)?.message} mensaje={g.mensaje}
      validacion={g.validacion} onGuardar={(v) => void g.guardar(v)} onSembrar={() => void g.sembrar()} onValidar={() => void g.validar()}
    />
  );
}

export default function ConfiguracionDevolucionesCompra(): React.ReactElement {
  useComprasRealtime();
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <EncabezadoPantalla titulo="Configuración de devoluciones de compra" descripcion="Flujo, motivos, tipos, reglas de aprobación y políticas por proveedor." />
      <Tabs defaultValue="estados" className="space-y-4">
        <TabsList className="flex h-auto flex-wrap">
          {ORDEN_CATALOGOS.map((r) => <TabsTrigger key={r} value={r}>{CATALOGOS_DEVOLUCION[r].titulo}</TabsTrigger>)}
          <TabsTrigger value="general">General</TabsTrigger>
        </TabsList>
        {ORDEN_CATALOGOS.map((r) => <TabsContent key={r} value={r}>{r === 'politicas' ? <TabPoliticas /> : <TabCatalogo recurso={r} />}</TabsContent>)}
        <TabsContent value="general"><TabGeneral /></TabsContent>
      </Tabs>
    </div>
  );
}
