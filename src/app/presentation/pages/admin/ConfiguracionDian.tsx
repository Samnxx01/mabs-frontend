/**
 * Pantalla "Configuración DIAN" (§10 y §12.3 punto 5): emisor, software, certificado, resoluciones con alertas,
 * recepción e historial de versiones. Ruta de vista esperada: `/admin/dian/configuracion` (la siembra el backend).
 * Carga diferida: el formulario y el historial son módulos lazy y los datos solo se piden al abrir cada pestaña.
 * Guardar es contable: sin optimismo, botón bloqueado hasta la respuesta. Página delgada: hook + vistas.
 * EN: DIAN configuration screen.
 *
 * Capas y carga:
 * - Cómo se carga la pantalla: lazy, por nombre de archivo (router/componentRegistry.ts y router/pageModules.ts); la ruta la define el backend.
 * - Componente → hook (hooks/compras/useDianConfig.ts, hooks/compras/useComprasRealtime.ts) → service (services/compras/dianConfigService.ts)
 *   → cliente HTTP (services/api#apiFetch). Socket: eventos de ventana reenviados por realtime/dataRealtime.ts.
 * - Orden de peticiones: al montar, obtenerConfigDian y listarAlertas en paralelo; listarVersiones solo al abrir la pestaña de historial;
 *   validarNumeroResolucion y guardarConfigDian por acción del usuario. Las dos vistas son módulos lazy.
 * - Recarga: caché por clave en stores/comprasCacheStore.ts (TTL 5 min); se invalida tras guardar (prefijo `dian:`) y por eventos de socket.
 * - validarDocumentoRecibido: NO EXISTE en esta pantalla.
 * - «Consultar clave técnica DIAN» (prefijos DIST y DS, producción): diálogo lazy ClaveTecnicaDianDialog → hooks/compras/useClaveTecnicaDian.ts.
 * - «Consultar resoluciones DIAN» (botón en Resoluciones de numeración, solo con configuración guardada): diálogo lazy
 *   ResolucionesDianDialog → hooks/compras/useResolucionesDian.ts → consultarResolucionesDian / importarResolucionesDian.
 */
import { VistaPantalla } from '@/app/presentation/components/compras/PestanaVista';
import { lazy, Suspense, useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useComprasRealtime } from '@/app/hooks/compras/useComprasRealtime';
import { useDianConfig } from '@/app/hooks/compras/useDianConfig';
import { useEntornoDian } from '@/app/hooks/compras/useEntornoDian';
import EntornoDianIndicador from '@/app/presentation/components/compras/EntornoDianIndicador';
import { BannerError, EncabezadoPantalla, SkeletonFilas } from '@/app/presentation/components/compras/CompraUi';
import { AYUDA_PANTALLAS } from '@/app/presentation/components/compras/ayudaPantallas';

const ConfigDianFormView = lazy(() => import('@/app/presentation/components/compras/ConfigDianFormView'));
const TransmisionDianView = lazy(() => import('@/app/presentation/components/compras/TransmisionDianView'));
const DianHistorialView = lazy(() => import('@/app/presentation/components/compras/DianHistorialView'));
const ResolucionesDianDialog = lazy(() => import('@/app/presentation/components/compras/ResolucionesDianDialog'));
const ClaveTecnicaDianDialog = lazy(() => import('@/app/presentation/components/compras/ClaveTecnicaDianDialog'));

function ContenidoConfiguracionDian(): React.ReactElement {
  useComprasRealtime();
  const [pestana, setPestana] = useState('configuracion');
  const [consultaDianAbierta, setConsultaDianAbierta] = useState(false);
  const [claveTecnicaAbierta, setClaveTecnicaAbierta] = useState(false);
  const d = useDianConfig(true, pestana === 'historial');
  const entorno = useEntornoDian();
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-6">
      <EncabezadoPantalla ayuda={AYUDA_PANTALLAS.configDian} titulo="Configuración DIAN" descripcion="Datos del emisor, software, certificado y resoluciones. El mismo emisor se actualiza. Al cambiar de emisor, el anterior queda inactivo." />
      <EntornoDianIndicador entorno={entorno.entorno} error={entorno.error} cargando={entorno.cargando} avisos={entorno.avisos} />
      <BannerError mensaje={d.errorCarga?.message} />
      <Tabs value={pestana} onValueChange={setPestana} className="space-y-4">
        <TabsList><TabsTrigger value="configuracion">Configuración</TabsTrigger><TabsTrigger value="transmision">Transmisión</TabsTrigger><TabsTrigger value="historial">Emisores guardados</TabsTrigger></TabsList>
        <TabsContent value="configuracion">
          {d.cargando ? <SkeletonFilas filas={8} /> : (
            <Suspense fallback={<SkeletonFilas filas={8} />}>
              <ConfigDianFormView
                form={d.form} alertas={d.alertas} guardando={d.guardando || d.leyendoCertificado} sucio={d.sucio} cambioRemoto={d.cambioRemoto}
                leyendoCertificado={d.leyendoCertificado} archivoSeleccionado={d.archivoSeleccionado} onCargarCertificado={(f) => void d.cargarCertificado(f)} onCancelarCertificado={d.cancelarCertificado} certificadoServidor={entorno.entorno?.certificado ?? null}
                error={d.error?.message} detallesError={(d.error?.errores ?? []).map((e) => e.mensaje).filter((m) => !d.error?.message.includes(m))}
                exito={d.exito} resultadoNumero={d.resultadoNumero} onEditar={d.editar} onAgregarResolucion={d.agregarResolucion}
                onQuitarResolucion={d.quitarResolucion} onEditarResolucion={d.editarResolucion} onProbarNumero={(t, n) => void d.probarNumero(t, n)}
                onGuardar={() => void d.guardar()} onDescartar={d.descartar}
                onConsultarResolucionesDian={d.existe ? () => setConsultaDianAbierta(true) : undefined}
                onConsultarClaveTecnicaDian={d.existe ? () => setClaveTecnicaAbierta(true) : undefined}
              />
            </Suspense>
          )}
        </TabsContent>
        {consultaDianAbierta ? (
          <Suspense fallback={null}>
            <ResolucionesDianDialog abierto={consultaDianAbierta} onCerrar={() => setConsultaDianAbierta(false)} ambienteConfiguracion={d.form.ambiente} />
          </Suspense>
        ) : null}
        {claveTecnicaAbierta ? (
          <Suspense fallback={null}>
            <ClaveTecnicaDianDialog abierto={claveTecnicaAbierta} onCerrar={() => setClaveTecnicaAbierta(false)} />
          </Suspense>
        ) : null}
        <TabsContent value="transmision">
          <Suspense fallback={<SkeletonFilas />}><TransmisionDianView /></Suspense>
        </TabsContent>
        <TabsContent value="historial">
          <Suspense fallback={<SkeletonFilas />}><DianHistorialView versiones={d.versiones} cargando={d.cargandoVersiones} /></Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}

/** Declara la vista de la pantalla antes de que su contenido pida APIs. */
export default function ConfiguracionDian(): React.ReactElement {
  return <VistaPantalla componente="ConfiguracionDian"><ContenidoConfiguracionDian /></VistaPantalla>;
}
