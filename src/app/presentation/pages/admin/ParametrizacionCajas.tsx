import { KeyRound, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import ModuleHelpButton from '@/app/presentation/components/common/ModuleHelpButton';
import Precarga from '@/app/presentation/components/common/Precarga';
import { useParametrizacionCajas } from './components/hooks/useParametrizacionCajas';
import SucursalesPanel from './components/sucursales/SucursalesPanel';
import PoliticasCajaPanel from './components/cajas/PoliticasCajaPanel';
import PoliticaCajaModal from './components/cajas/PoliticaCajaModal';
import PoliticaCajaDialogos from './components/cajas/PoliticaCajaDialogos';
import AutorizacionesCajaPanel from './components/cajas/AutorizacionesCajaPanel';
import SimuladorCajaPanel from './components/cajas/SimuladorCajaPanel';
import PinSupervisoresModal from './components/cajas/PinSupervisoresModal';
import { AYUDA_CAJAS } from './components/cajas/cajasUtils';
import { useEmpresaCajas } from './components/hooks/useEmpresaCajas';
import SelectorSimple from './components/cajas/SelectorSimple';

/**
 * Administración de las reglas operativas de cajas y cajeras. El super usuario elige la empresa (el backend lo valida);
 * el contenido se remonta al cambiarla para recargar todo con esa empresa.
 */
export default function ParametrizacionCajas() {
  const empresa = useEmpresaCajas();
  if (!empresa.listo) return <Precarga mensaje="Cargando parametrización de cajas" />;
  return (
    <div className="space-y-3">
      {empresa.disponible ? (
        <div className="max-w-md">
          <SelectorSimple etiqueta="Empresa a parametrizar (solo super usuario)" valor={empresa.seleccion} opciones={empresa.opciones} onChange={empresa.elegir} />
        </div>
      ) : null}
      <ContenidoParametrizacionCajas key={empresa.clave} />
    </div>
  );
}

function ContenidoParametrizacionCajas() {
  const estado = useParametrizacionCajas();
  if (estado.cargando) return <Precarga mensaje="Cargando parametrización de cajas" />;
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0">
        <div className="space-y-1.5">
          <CardTitle className="flex items-center gap-2"><Wallet className="h-5 w-5" />Parametrización de cajas y cajeras</CardTitle>
          <CardDescription>Reglas operativas versionadas por sucursal, punto de venta, rol y usuario.</CardDescription>
        </div>
        <div className="flex items-center gap-2">
          {/* Se habilita cuando existe al menos una política: los supervisores salen de su «Roles que pueden autorizar». */}
          <Button type="button" variant="outline" size="sm" id="btn-pin-supervisores" disabled={estado.politicas.length === 0}
            title={estado.politicas.length === 0 ? 'Crea primero una política de caja' : 'PIN personal de los supervisores'}
            onClick={() => estado.setPinSupervisores('')}>
            <KeyRound className="mr-2 h-4 w-4" />PIN de supervisores
          </Button>
          <ModuleHelpButton compact id="btn-ayuda-parametrizacion-cajas" title={AYUDA_CAJAS.title} description={AYUDA_CAJAS.description} details={AYUDA_CAJAS.details} />
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {estado.error ? <div className="rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">{estado.error}</div> : null}
        <Tabs defaultValue="politicas">
          <TabsList className="h-auto flex-wrap">
            <TabsTrigger value="politicas">Políticas</TabsTrigger>
            <TabsTrigger value="sucursales">Sucursales</TabsTrigger>
            <TabsTrigger value="autorizaciones">Autorizaciones</TabsTrigger>
            <TabsTrigger value="simulador">Simulador</TabsTrigger>
          </TabsList>
          <TabsContent value="politicas"><PoliticasCajaPanel estado={estado} /></TabsContent>
          <TabsContent value="sucursales"><SucursalesPanel alCambiar={estado.cargar} /></TabsContent>
          <TabsContent value="autorizaciones">
            {estado.catalogo ? <AutorizacionesCajaPanel catalogo={estado.catalogo} opciones={estado.opciones} /> : null}
          </TabsContent>
          <TabsContent value="simulador">
            {estado.catalogo ? <SimuladorCajaPanel catalogo={estado.catalogo} opciones={estado.opciones} /> : null}
          </TabsContent>
        </Tabs>
        {estado.catalogo && estado.edicion !== undefined ? (
          <PoliticaCajaModal
            catalogo={estado.catalogo}
            opciones={estado.opciones}
            politica={estado.edicion}
            onClose={() => estado.setEdicion(undefined)}
            onSaved={estado.alGuardarPolitica}
          />
        ) : null}
        <PoliticaCajaDialogos estado={estado} />
        {estado.pinSupervisores !== undefined ? (
          <PinSupervisoresModal politicaInicial={estado.pinSupervisores || null} onClose={() => estado.setPinSupervisores(undefined)} />
        ) : null}
      </CardContent>
    </Card>
  );
}
