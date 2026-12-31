/**
 * Selectores de departamento y ciudad de la sucursal, alimentados por el catálogo geográfico parametrizado.
 * Solo presentación: las opciones las calcula `sucursalUtils` y el catálogo lo carga `useSucursalModal`.
 * Se guarda el nombre (el contrato de sucursal es texto), igual que antes.
 * EN: Department/city selects for the branch form, fed by the parameterized geographic catalog.
 */
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { DepartamentoUbicacion } from '@/app/services/sucursalesService';
import { opcionesCiudad, opcionesDepartamento, type OpcionUbicacion } from './sucursalUtils';

type Props = {
  catalogo: DepartamentoUbicacion[];
  estado: 'cargando' | 'listo' | 'error';
  departamento: string;
  ciudad: string;
  disabled: boolean;
  onDepartamento: (valor: string) => void;
  onCiudad: (valor: string) => void;
};

type CampoProps = {
  id: string; etiqueta: string; valor: string; opciones: OpcionUbicacion[];
  placeholder: string; disabled: boolean; onChange: (valor: string) => void;
};

function CampoUbicacion({ id, etiqueta, valor, opciones, placeholder, disabled, onChange }: CampoProps) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{etiqueta}</Label>
      <Select value={valor || undefined} disabled={disabled} onValueChange={onChange}>
        <SelectTrigger id={id} aria-label={etiqueta}><SelectValue placeholder={placeholder} /></SelectTrigger>
        <SelectContent className="max-h-72">
          {opciones.map((o) => (
            <SelectItem key={o.valor} value={o.valor}>{o.fueraCatalogo ? `${o.valor} (no está en el catálogo)` : o.valor}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default function SelectorUbicacionSucursal({ catalogo, estado, departamento, ciudad, disabled, onDepartamento, onCiudad }: Props) {
  const cargando = estado === 'cargando';
  const departamentos = opcionesDepartamento(catalogo, departamento);
  const ciudades = opcionesCiudad(catalogo, departamento, ciudad);
  return (
    <>
      <CampoUbicacion id="suc-departamento" etiqueta="Departamento" valor={departamento} opciones={departamentos}
        placeholder={cargando ? 'Cargando catálogo…' : 'Selecciona el departamento'}
        disabled={disabled || cargando || departamentos.length === 0} onChange={onDepartamento} />
      <CampoUbicacion id="suc-ciudad" etiqueta="Ciudad" valor={ciudad} opciones={ciudades}
        placeholder={departamento ? 'Selecciona la ciudad' : 'Primero elige el departamento'}
        disabled={disabled || cargando || ciudades.length === 0} onChange={onCiudad} />
      {estado === 'error' ? (
        <p className="text-xs text-destructive md:col-span-2">No se pudo cargar el catálogo de departamentos y ciudades. Cierra y vuelve a abrir el formulario.</p>
      ) : null}
    </>
  );
}
