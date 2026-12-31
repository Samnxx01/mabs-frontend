/**
 * Página «Asignar cajas»: crea puntos de venta (cajas POS) y los asigna a sus sucursales, sin entrar a la
 * parametrización completa. Reutiliza el estado de sucursales y el formulario «Nuevo punto de venta»; esos
 * subcomponentes necesitan sus props, por eso la ruta debe apuntar a esta página y no a `NuevoPuntoVentaModal`.
 * El super usuario elige la empresa (el backend lo valida); los demás trabajan con la empresa del JWT.
 * EN: POS register creation and branch assignment page.
 */
import { Plus, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import ModuleHelpButton from '@/app/presentation/components/common/ModuleHelpButton';
import Precarga from '@/app/presentation/components/common/Precarga';
import { useEmpresaCajas } from './components/hooks/useEmpresaCajas';
import { useSucursales } from './components/hooks/useSucursales';
import { useNuevoPuntoVenta } from './components/hooks/useNuevoPuntoVenta';
import SelectorSimple from './components/cajas/SelectorSimple';
import AsignacionPuntosVenta from './components/sucursales/AsignacionPuntosVenta';
import NuevoPuntoVentaModal from './components/sucursales/NuevoPuntoVentaModal';
import SucursalDialogos from './components/sucursales/SucursalDialogos';

const AYUDA_ASIGNAR_CAJAS = {
  title: 'Asignar cajas',
  description: 'Crea puntos de venta y asígnalos a una sucursal.',
  details: [
    '1. «Nuevo punto de venta» pide código, nombre, sucursal activa y una bodega relacionada con esa sucursal.',
    '2. Si no eres super usuario, la sucursal debe ser del corporativo de tu empresa.',
    '3. Para mover una caja a otra sucursal elige la nueva en su selector e indica el motivo; no se permite con turno abierto.',
    '4. Las sucursales, sus bodegas y su corporativo se administran en Parametrización de cajas → Sucursales.',
  ],
};

/** Sin acción extra al cambiar: esta página no tiene otras pestañas que refrescar. */
const sinOtrasPestanas = async () => {};

export default function AsignarCajas() {
  const empresa = useEmpresaCajas();
  if (!empresa.listo) return <Precarga mensaje="Cargando cajas" />;
  return (
    <div className="space-y-3">
      {empresa.disponible ? (
        <div className="max-w-md">
          <SelectorSimple etiqueta="Empresa (solo super usuario)" valor={empresa.seleccion} opciones={empresa.opciones} onChange={empresa.elegir} />
        </div>
      ) : null}
      {/* Remontar con la empresa elegida recarga sucursales, bodegas y cajas de esa empresa. */}
      <ContenidoAsignarCajas key={empresa.clave} />
    </div>
  );
}

function ContenidoAsignarCajas() {
  const estado = useSucursales(sinOtrasPestanas);
  const nuevoPuntoVenta = useNuevoPuntoVenta(estado.refrescar);
  if (estado.cargando) return <Precarga mensaje="Cargando cajas" />;
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div className="space-y-1.5">
          <CardTitle className="flex items-center gap-2"><Store className="h-5 w-5" />Asignar cajas</CardTitle>
          <CardDescription>Puntos de venta de la empresa y la sucursal a la que pertenecen.</CardDescription>
        </div>
        <ModuleHelpButton compact id="btn-ayuda-asignar-cajas" title={AYUDA_ASIGNAR_CAJAS.title}
          description={AYUDA_ASIGNAR_CAJAS.description} details={AYUDA_ASIGNAR_CAJAS.details} />
      </CardHeader>
      <CardContent className="space-y-4">
        {estado.error ? <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{estado.error}</div> : null}
        <div className="flex justify-end">
          <Button type="button" size="sm" onClick={nuevoPuntoVenta.abrir}><Plus className="h-4 w-4" />Nuevo punto de venta</Button>
        </div>
        <AsignacionPuntosVenta estado={estado} />
        <SucursalDialogos estado={estado} />
        <NuevoPuntoVentaModal estado={nuevoPuntoVenta} sucursales={estado.sucursales} bodegas={estado.bodegas} />
      </CardContent>
    </Card>
  );
}
