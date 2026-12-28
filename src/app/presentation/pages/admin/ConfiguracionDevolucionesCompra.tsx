/**
 * Pantalla "Configuración de devoluciones de compra". Agrupa las pestañas; cada una es un componente propio
 * (`devoluciones-config/`) registrable como vista, con sus APIs y su alcance. Radix desmonta las inactivas y cada
 * componente se carga al abrirlo.
 */
import { lazy, Suspense, type ComponentType } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EncabezadoPantalla, SkeletonFilas } from '@/app/presentation/components/compras/CompraUi';
import { AYUDA_PANTALLAS } from '@/app/presentation/components/compras/ayudaPantallas';
import { PestanaVista } from '@/app/presentation/components/compras/PestanaVista';
import { PESTANAS_CONFIG_DEVOLUCION } from '@/app/services/compras/vistasConfigDevolucion';

const COMPONENTES: Record<string, ComponentType> = {
  ConfigDevolucionEstados: lazy(() => import('./devoluciones-config/ConfigDevolucionEstados')),
  ConfigDevolucionTransiciones: lazy(() => import('./devoluciones-config/ConfigDevolucionTransiciones')),
  ConfigDevolucionMotivos: lazy(() => import('./devoluciones-config/ConfigDevolucionMotivos')),
  ConfigDevolucionTipos: lazy(() => import('./devoluciones-config/ConfigDevolucionTipos')),
  ConfigDevolucionReglasAprobacion: lazy(() => import('./devoluciones-config/ConfigDevolucionReglasAprobacion')),
  ConfigDevolucionPoliticas: lazy(() => import('./devoluciones-config/ConfigDevolucionPoliticas')),
  ConfigDevolucionGeneral: lazy(() => import('./devoluciones-config/ConfigDevolucionGeneral')),
};
const Alcance = lazy(() => import('./devoluciones-config/ConfigDevolucionAlcance'));

export default function ConfiguracionDevolucionesCompra(): React.ReactElement {
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <EncabezadoPantalla ayuda={AYUDA_PANTALLAS.devolucionConfig} titulo="Configuración de devoluciones de compra" descripcion="Flujo, motivos, tipos, reglas de aprobación y políticas por proveedor." />
      <Tabs defaultValue="estados" className="space-y-4">
        <TabsList className="flex h-auto flex-wrap">
          {PESTANAS_CONFIG_DEVOLUCION.map((p) => <TabsTrigger key={p.id} value={p.id}>{p.titulo}</TabsTrigger>)}
          <TabsTrigger value="alcance">Alcance</TabsTrigger>
        </TabsList>
        {PESTANAS_CONFIG_DEVOLUCION.map((p) => {
          const Contenido = COMPONENTES[p.componente];
          return (
            <TabsContent key={p.id} value={p.id}>
              <PestanaVista pestana={p}><Suspense fallback={<SkeletonFilas />}><Contenido /></Suspense></PestanaVista>
            </TabsContent>
          );
        })}
        <TabsContent value="alcance"><Suspense fallback={<SkeletonFilas />}><Alcance /></Suspense></TabsContent>
      </Tabs>
    </div>
  );
}
