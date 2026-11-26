import Precarga from '@/app/presentation/components/common/Precarga';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from '@/components/ui/select';
import { usePatrocinadoresPublicidad } from '@/app/hooks/usePatrocinadoresPublicidad';

type Props = {
  value: string;
  onChange: (key: 'patrocinadorReferidos' | 'patrocinadorCorporativoId', value: string) => void;
};
const VACIO = '__predeterminado__';

export default function PatrocinadorPublicidadSelect({ value, onChange }: Props) {
  const { datos, buscar, setBuscar, valorConsultado, cargando, error, cargarMas, actualizar } = usePatrocinadoresPublicidad(value);

  // El backend puede devolver el ID público equivalente al ID guardado previamente.
  const seleccionado = datos.usuarios.find(usuario => usuario.id === value || (value === valorConsultado && usuario.esSeleccionado));
  const valorSelect = value ? seleccionado?.id || value : VACIO;
  return <div className="space-y-3">
    <div className="space-y-2">
      <Label htmlFor="patrocinador-buscar">Buscar patrocinador elegible</Label>
      <Input id="patrocinador-buscar" value={buscar} onChange={event => setBuscar(event.target.value)} placeholder="Nombre o correo" />
      <Label htmlFor="patrocinadorReferidos">Patrocinador por defecto del banner</Label>
      <Select value={valorSelect} disabled={cargando || Boolean(error)} onValueChange={id => {
        const usuario = datos.usuarios.find(item => item.id === id);
        onChange('patrocinadorReferidos', id === VACIO ? '' : id);
        onChange('patrocinadorCorporativoId', usuario?.corporativoId || '');
      }}>
        <SelectTrigger id="patrocinadorReferidos"><SelectValue placeholder={cargando ? <Precarga variante="linea" mensaje="Consultando usuarios elegibles" /> : 'Selecciona un patrocinador'} /></SelectTrigger>
        <SelectContent className="max-h-72">
          <SelectItem value={VACIO}>Usar USER_REFERIDOS_PADRE</SelectItem>
          {value && !seleccionado ? <SelectItem value={value} disabled>Patrocinador guardado no disponible</SelectItem> : null}
          {datos.corporativos.map(corporativo => {
            const usuarios = datos.usuarios.filter(usuario => usuario.corporativoId === corporativo.id);
            return usuarios.length ? <SelectGroup key={corporativo.id}>
              <SelectLabel>{corporativo.nombre}</SelectLabel>
              {usuarios.map(usuario => <SelectItem key={usuario.id} value={usuario.id}>{usuario.nombre || usuario.correo} · {usuario.correo}</SelectItem>)}
            </SelectGroup> : null;
          })}
        </SelectContent>
      </Select>
      {cargando ? <p className="text-xs text-muted-foreground" role="status"><Precarga variante="linea" mensaje="Validando usuarios elegibles" /></p> : null}
      {!cargando && !error && !datos.usuarios.length ? <p className="text-xs text-muted-foreground">No hay usuarios elegibles en esta página para el corporativo y la búsqueda seleccionados.</p> : null}
      {error ? <p className="text-xs text-destructive" role="alert">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" disabled={cargando} onClick={actualizar}>Actualizar lista</Button>
        {datos.siguiente ? <Button type="button" variant="outline" size="sm" disabled={cargando || Boolean(error)} onClick={() => void cargarMas()}>Cargar más usuarios</Button> : null}
      </div>
      <p className="text-xs text-muted-foreground">Solo se muestran usuarios activos y habilitados para referidos dentro del alcance corporativo de tu sesión. Sin patrocinador seleccionado se usa USER_REFERIDOS_PADRE. Una invitación válida conserva su referido.</p>
    </div>
  </div>;
}
