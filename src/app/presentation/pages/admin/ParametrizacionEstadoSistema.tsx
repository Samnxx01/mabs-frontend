import React from 'react';
import { Activity, Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useParametrizacionEstadoSistema } from './hooks/useParametrizacionEstadoSistema';

const CAMPOS = [
  {
    campo: 'intervaloMinutos',
    etiqueta: 'Tiempo de validación (minutos)',
    ayuda: 'Cada cuánto se vuelven a validar Wompi y la DIAN, y se refresca la pantalla de estado.',
  },
  {
    campo: 'inactividadMinutos',
    etiqueta: 'Apagar sin consultas (minutos)',
    ayuda: 'Si nadie consulta el estado durante este tiempo, el vigilante se detiene hasta la siguiente consulta.',
  },
] as const;

export default function ParametrizacionEstadoSistema(): React.ReactElement {
  const vm = useParametrizacionEstadoSistema();

  if (vm.cargando) {
    return (
      <div className="flex items-center justify-center gap-2 p-10 text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Cargando parametrización…
      </div>
    );
  }
  if (!vm.config) {
    return (
      <div role="alert" className="space-y-3 p-6">
        <p>{vm.error || 'No fue posible cargar la parametrización.'}</p>
        <Button onClick={() => void vm.cargar()}>Reintentar</Button>
      </div>
    );
  }

  const { limites } = vm.config;

  return (
    <div className="mx-auto max-w-2xl p-4 md:p-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Activity className="h-5 w-5" /> Estado del sistema</CardTitle>
          <CardDescription>Los cambios se aplican sin reiniciar el servidor y quedan en la auditoría.</CardDescription>
        </CardHeader>
        <CardContent>
          <form
            className="space-y-5"
            onSubmit={(e) => { e.preventDefault(); void vm.guardar(); }}
          >
            {CAMPOS.map(({ campo, etiqueta, ayuda }) => (
              <div key={campo} className="space-y-1.5">
                <Label htmlFor={campo}>{etiqueta}</Label>
                <Input
                  id={campo}
                  type="number"
                  required
                  min={limites[campo].minimo}
                  max={limites[campo].maximo}
                  value={vm.formulario[campo]}
                  onChange={(e) => vm.cambiar(campo, e.target.value)}
                />
                <p className="text-xs text-muted-foreground">
                  {ayuda} Entre {limites[campo].minimo} y {limites[campo].maximo}.
                </p>
              </div>
            ))}
            <div className="flex flex-wrap justify-end gap-2">
              <Button type="button" variant="outline" disabled={vm.guardando} onClick={vm.restaurar}>
                Valores por defecto
              </Button>
              <Button type="submit" disabled={vm.guardando}>
                {vm.guardando ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Guardar
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
