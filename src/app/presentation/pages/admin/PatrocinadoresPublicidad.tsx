import Precarga from '@/app/presentation/components/common/Precarga';
import { usePatrocinadoresPublicidad } from '@/app/hooks/usePatrocinadoresPublicidad';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

/** Catálogo de patrocinadores elegibles, reutiliza el mismo consumo del editor de banners. */
export default function PatrocinadoresPublicidad() {
  const { datos, buscar, setBuscar, cargando, error, cargarMas, actualizar } = usePatrocinadoresPublicidad();
  return <Card>
    <CardHeader>
      <CardTitle>Patrocinadores de referidos</CardTitle>
      <CardDescription>Usuarios activos y habilitados para referidos dentro del alcance corporativo de tu sesión.</CardDescription>
    </CardHeader>
    <CardContent className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="patrocinadores-buscar">Buscar por nombre o correo</Label>
        <Input id="patrocinadores-buscar" value={buscar} onChange={event => setBuscar(event.target.value)} placeholder="Nombre o correo" />
      </div>
      <Button type="button" variant="outline" disabled={cargando} onClick={actualizar}>Actualizar lista</Button>
      {cargando ? <Precarga variante="seccion" mensaje="Consultando usuarios elegibles" /> : null}
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
      {!error && datos.corporativos.map(corporativo => {
        const usuarios = datos.usuarios.filter(usuario => usuario.corporativoId === corporativo.id);
        if (!usuarios.length) return null;
        return <section key={corporativo.id} className="overflow-hidden rounded-lg border">
          <h2 className="border-b bg-muted/30 px-4 py-3 font-semibold">{corporativo.nombre}</h2>
          <ul className="divide-y">
            {usuarios.map(usuario => <li key={usuario.id} className="px-4 py-3">
              <p className="font-medium">{usuario.nombre || usuario.correo}</p>
              <p className="break-all text-sm text-muted-foreground">{usuario.correo}</p>
            </li>)}
          </ul>
        </section>;
      })}
      {!cargando && !error && !datos.usuarios.length ? <p className="text-sm text-muted-foreground">No hay usuarios elegibles en esta página para la búsqueda actual.</p> : null}
      {!error && datos.siguiente ? <Button type="button" variant="outline" disabled={cargando} onClick={() => void cargarMas()}>Cargar más usuarios</Button> : null}
    </CardContent>
  </Card>;
}
