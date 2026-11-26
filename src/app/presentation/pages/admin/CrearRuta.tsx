import Precarga from '@/app/presentation/components/common/Precarga';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import RutaDatosForm from './editar-ruta/components/RutaDatosForm';
import { useCrearRuta } from './hooks/useCrearRuta';
import { CrearRutaProps } from './hooks/crearRutaTipos';
export type { CrearRutaProps } from './hooks/crearRutaTipos';

export default function CrearRuta(props: CrearRutaProps = {}) {
  const {
    crear,
    form,
    setForm,
    pathManual,
    setPathManual,
    rutas,
    tipos,
    accesos,
    cargando,
    guardando,
    permitido,
    error,
    setRevision,
  } = useCrearRuta(props);

  return <div className="mx-auto max-w-5xl p-4 sm:p-6"><Card>
    <CardHeader><CardTitle>Crear ruta</CardTitle></CardHeader>
    <CardContent className="space-y-5">
      {cargando && <Precarga variante="seccion" mensaje="Cargando catálogos" />}
      {error && <div role="alert">{error} <Button variant="outline" onClick={() => setRevision((value) => value + 1)}>Reintentar</Button></div>}
      {!cargando && !error && !permitido && <p role="alert">Tu rol no tiene permiso para crear rutas.</p>}
      <form className="space-y-5" onSubmit={(event) => { event.preventDefault(); void crear(); }}>
        <RutaDatosForm form={form} onChange={setForm} rutas={rutas} tipos={tipos} accesos={accesos} pathAutomatico pathManual={pathManual} onPathManualChange={setPathManual} ocultarHerencia bloqueado={cargando || guardando || !permitido || Boolean(error)} />
        <div className="flex justify-end"><Button type="submit" disabled={cargando || guardando || !permitido || Boolean(error)}>{guardando ? 'Creando…' : 'Crear ruta'}</Button></div>
      </form>
    </CardContent>
  </Card></div>;

}
