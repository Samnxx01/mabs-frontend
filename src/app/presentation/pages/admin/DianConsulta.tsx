import { TabConsultarZip } from './components/dian-consulta/TabConsultarZip';
import { Search, FileText, Send, History } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TabConsultarCufe } from './components/dian-consulta/TabConsultarCufe';
import { TabConsultarXml } from './components/dian-consulta/TabConsultarXml';
import { TabEnviarPrueba } from './components/dian-consulta/TabEnviarPrueba';
import { TabTrazabilidad } from './components/dian-consulta/TabTrazabilidad';
import { useEntornoDian } from '@/app/hooks/compras/useEntornoDian';
import EntornoDianIndicador from '@/app/presentation/components/compras/EntornoDianIndicador';
import { AyudaDianGeneral } from '@/app/presentation/components/dian/AyudaDian';

const DianConsulta = (): React.ReactElement => {
  const entorno = useEntornoDian();
  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-lg bg-info/10 p-2">
            <FileText className="h-6 w-6 text-info" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Consultor DIAN</h1>
            <p className="text-sm text-muted-foreground">
              Consulta y prueba los endpoints de facturación electrónica ante la DIAN
            </p>
          </div>
          <div className="ml-auto"><AyudaDianGeneral /></div>
        </div>
        <div className="mt-4">
          <EntornoDianIndicador entorno={entorno.entorno} error={entorno.error} cargando={entorno.cargando} avisos={entorno.avisos} />
        </div>
      </div>

      <Tabs defaultValue="cufe" className="space-y-4">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1 sm:grid-cols-5">
          <TabsTrigger value="cufe" className="gap-2 text-xs sm:text-sm">
            <Search className="h-4 w-4" />
            <span className="hidden sm:inline">Consultar por </span>CUFE
          </TabsTrigger>
          <TabsTrigger value="zip" className="gap-2 text-xs sm:text-sm">
            <Search className="h-4 w-4" />ZipKey
          </TabsTrigger>
          <TabsTrigger value="xml" className="gap-2 text-xs sm:text-sm">
            <FileText className="h-4 w-4" />
            <span className="hidden sm:inline">Consultar desde </span>XML
          </TabsTrigger>
          <TabsTrigger value="enviar" className="gap-2 text-xs sm:text-sm">
            <Send className="h-4 w-4" />
            <span className="hidden sm:inline">Enviar </span>Prueba
          </TabsTrigger>
          <TabsTrigger value="trazabilidad" className="gap-2 text-xs sm:text-sm">
            <History className="h-4 w-4" />
            Trazabilidad
          </TabsTrigger>
        </TabsList>

        <TabsContent value="cufe">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Consultar por CUFE</CardTitle>
              <CardDescription>
                Ingresa el CUFE (Código Único de Factura Electrónica) de 96 caracteres para obtener
                el estado detallado de la factura directamente desde la DIAN vía <code className="bg-muted px-1 rounded text-xs">GetStatus</code>.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TabConsultarCufe />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="zip">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Consultar por ZipKey</CardTitle>
              <CardDescription>Consulta el resultado de un envio ya recibido por la DIAN usando su ZipKey. No necesitas generar otra factura.</CardDescription>
            </CardHeader>
            <CardContent><TabConsultarZip /></CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="xml">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Consultar desde XML</CardTitle>
              <CardDescription>
                Pega el XML UBL 2.1 de una factura electrónica. El sistema extrae automáticamente
                el CUFE del campo <code className="bg-muted px-1 rounded text-xs">cbc:UUID</code> y consulta su estado en la DIAN.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TabConsultarXml />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="enviar">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Enviar Factura de Prueba</CardTitle>
              <CardDescription>
                Genera el XML UBL 2.1, lo firma con XAdES-BES y lo envía al set de pruebas DIAN
                (<code className="bg-muted px-1 rounded text-xs">SendTestSetAsync</code>). Recibe el ZipKey para
                consultar el estado del proceso.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TabEnviarPrueba />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trazabilidad">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Trazabilidad de envío a la DIAN</CardTitle>
              <CardDescription>
                Historial completo de eventos (envíos, reintentos, consultas) de una factura electrónica.
                Desde aquí también puedes solicitar un reenvío a la DIAN.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TabTrazabilidad />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DianConsulta;
