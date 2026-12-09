import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CatalogoCaja, OpcionesCaja } from '@/app/services/cajasParametrizacionService';
import { useSimuladorCaja } from '../hooks/useSimuladorCaja';
import SelectorSimple from './SelectorSimple';

const NUMEROS = [['monto', 'Monto'], ['diferencia', 'Diferencia de caja (negativa si falta)']] as const;

/** Prueba una política antes de que se encuentre en el mostrador. */
export default function SimuladorCajaPanel({ catalogo, opciones }: { catalogo: CatalogoCaja; opciones: OpcionesCaja }) {
  const s = useSimuladorCaja();
  return (
    <div className="space-y-3">
      <div className="grid gap-3 md:grid-cols-3">
        <SelectorSimple etiqueta="Punto de venta" valor={s.form.cajaId} opciones={opciones.puntosVenta} onChange={(cajaId) => s.cambiar({ cajaId })} />
        <SelectorSimple etiqueta="Operación" valor={s.form.operacion} opciones={catalogo.operaciones.map((o) => ({ id: o.codigo, nombre: o.etiqueta }))} onChange={(operacion) => s.cambiar({ operacion })} />
        <SelectorSimple etiqueta="Usuario (opcional: tú)" valor={s.form.usuarioId} opciones={opciones.usuarios} onChange={(usuarioId) => s.cambiar({ usuarioId })} />
        <SelectorSimple etiqueta="Rol del usuario elegido" valor={s.form.rol} opciones={opciones.roles.map((r) => ({ id: r, nombre: r }))} onChange={(rol) => s.cambiar({ rol })} />
        {NUMEROS.map(([clave, etiqueta]) => (
          <div key={clave} className="space-y-1">
            <Label htmlFor={`sim-${clave}`}>{etiqueta}</Label>
            <Input id={`sim-${clave}`} type="number" value={s.form[clave]} onChange={(e) => s.cambiar({ [clave]: e.target.value })} />
          </div>
        ))}
        <div className="space-y-1 md:col-span-3">
          <Label htmlFor="sim-motivo">Motivo u observación</Label>
          <Input id="sim-motivo" value={s.form.motivo} onChange={(e) => s.cambiar({ motivo: e.target.value })} />
        </div>
      </div>
      <div className="flex justify-end">
        <Button type="button" size="sm" disabled={!s.completo || s.consultando} onClick={() => void s.simular()}>Simular</Button>
      </div>
      {s.resultado ? (
        <div className="space-y-1 rounded-md border border-border p-3 text-sm">
          <div className="font-medium">{s.resultado.politica ? `Aplica ${s.resultado.politica.nombre} (versión ${s.resultado.politica.version})` : 'Ninguna política aplica'}</div>
          <div className={s.resultado.permitida ? 'text-success' : 'text-destructive'}>{s.resultado.permitida ? 'Permitida' : 'Bloqueada'}</div>
          {s.resultado.bloqueos.map((texto) => <div key={texto} className="text-destructive">{texto}</div>)}
          {s.resultado.requiereSupervisor.map((texto) => <div key={texto}>Supervisor: {texto}</div>)}
        </div>
      ) : null}
    </div>
  );
}
