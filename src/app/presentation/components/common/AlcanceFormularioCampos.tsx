import { useId } from 'react';
import { useAlcanceFormularioCampos } from '@/app/hooks/useAlcanceFormularioCampos';
import { Button } from '@/components/ui/button';
import type { AlcanceFormulario, TenantFormularioOpcion } from '@/app/services/alcanceFormularioService';

type Props = {
  value: AlcanceFormulario;
  onChange: (value: AlcanceFormulario) => void;
  opciones: TenantFormularioOpcion[];
  tenantPredeterminado: string;
  loading?: boolean;
  error?: string;
  disabled?: boolean;
  // Todo formulario que muestra alcance debe conectar su guardado independiente.
  onGuardarAlcance: () => void | Promise<void>;
  guardandoAlcance?: boolean;
  textoGuardarAlcance?: string;
};

/** Selector reutilizable de propietario y aplicacion. El backend revalida cada opcion al guardar. */
export default function AlcanceFormularioCampos({ value, onChange, opciones, tenantPredeterminado, loading, error, disabled, onGuardarAlcance, guardandoAlcance, textoGuardarAlcance = 'Guardar alcance' }: Props) {
  const id = useId();
  const { propietario, propietarioDisponible, filas, cambiarPropietario, marcarDestino } =
    useAlcanceFormularioCampos(value, tenantPredeterminado, opciones, onChange);
  return <fieldset className="space-y-3 rounded-md border p-3" disabled={disabled || loading || guardandoAlcance || Boolean(error)}>
    <legend className="px-1 text-sm font-medium">Alcance de tenants</legend>
    {loading ? <p role="status" className="text-sm">Cargando tenants...</p> : error ? <p role="alert" className="text-sm text-destructive">{error}</p> : <>
      <label htmlFor={id} className="block text-sm">Tenant propietario</label>
      <select id={id} className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={propietario}
        onChange={event => cambiarPropietario(event.target.value)}>
        {!propietarioDisponible && <option value={propietario}>{propietario ? 'Propietario fuera de las opciones disponibles' : 'Selecciona un tenant'}</option>}
        {opciones.map(opcion => <option key={opcion.tenantId} value={opcion.tenantId}>{opcion.label}</option>)}
      </select>
      <p className="break-all text-xs text-muted-foreground">ID del propietario: <code>{propietario}</code></p>
      <p className="text-sm font-medium">Tenants donde aplica</p>
      <div className="max-h-40 space-y-2 overflow-y-auto">
        {filas.map(opcion => <label key={opcion.tenantId} className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={opcion.checked} disabled={opcion.esPropietario}
            onChange={event => marcarDestino(opcion.tenantId, event.target.checked)} />
          <span>{opcion.label}{opcion.esPropietario ? ' (propietario)' : ''}<code className="block break-all text-xs text-muted-foreground">{opcion.tenantId}</code></span>
        </label>)}
      </div>
      <p className="text-xs text-muted-foreground">El propietario siempre está incluido. Compartir permite usar el registro; la edición conserva sus permisos.</p>
      <div className="flex justify-end">
        <Button type="button" disabled={disabled || loading || guardandoAlcance} onClick={() => void onGuardarAlcance()}>
          {guardandoAlcance ? 'Guardando alcance...' : textoGuardarAlcance}
        </Button>
      </div>
    </>}
  </fieldset>;
}
