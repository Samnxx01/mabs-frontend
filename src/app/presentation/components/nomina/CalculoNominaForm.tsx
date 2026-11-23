import { Calculator, Loader2, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CalculoNominaResultado } from './CalculoNominaResultado';
import { useCalculoNominaForm } from './hooks/useCalculoNominaForm';
import { ConceptoHoras } from './hooks/calculoNominaFormTipos';

export function CalculoNominaForm() {
  const {
    conceptosPorGrupo,
    ejecutar,
    toggleConcepto,
    loading,
    loadingConceptos,
    resultado,
    conceptosHoras,
    activos,
    horas,
    setHoras,
    sueldoBase,
    setSueldoBase,
    periodo,
    setPeriodo,
    horasOrdinarias,
    setHorasOrdinarias,
    otrosIngresos,
    setOtrosIngresos,
    otrosDescuentos,
    setOtrosDescuentos,
    baseSSManual,
    setBaseSSManual,
    empleadoId,
    setEmpleadoId,
  } = useCalculoNominaForm();

  const renderConceptos = (lista: ConceptoHoras[]) => (
    <div className="grid gap-3 md:grid-cols-2">
      {lista.map((c) => (
        <div key={c.codigo} className="flex items-center gap-3 rounded-md border p-3">
          <Checkbox
            id={c.codigo}
            checked={Boolean(activos[c.codigo])}
            onCheckedChange={(v) => toggleConcepto(c.codigo, Boolean(v))}
          />
          <div className="flex-1 space-y-1">
            <Label htmlFor={c.codigo} className="cursor-pointer">{c.nombre}</Label>
            {activos[c.codigo] && (
              <Input
                type="number"
                min={0}
                step="0.5"
                placeholder="Cantidad de horas"
                value={horas[c.codigo] || ''}
                onChange={(e) => setHoras((p) => ({ ...p, [c.codigo]: e.target.value }))}
              />
            )}
          </div>
        </div>
      ))}
    </div>
  );


  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Liquidación de nómina
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <Label>Sueldo base mensual *</Label>
              <Input type="number" min={1} value={sueldoBase} onChange={(e) => setSueldoBase(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Periodo (YYYY-MM) *</Label>
              <Input value={periodo} onChange={(e) => setPeriodo(e.target.value)} placeholder="2026-06" />
            </div>
            <div className="space-y-2">
              <Label>ID empleado (opcional)</Label>
              <Input value={empleadoId} onChange={(e) => setEmpleadoId(e.target.value)} placeholder="Para historial" />
            </div>
            <div className="space-y-2">
              <Label>Horas ordinarias trabajadas</Label>
              <Input type="number" min={0} value={horasOrdinarias} onChange={(e) => setHorasOrdinarias(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Otros ingresos</Label>
              <Input type="number" min={0} value={otrosIngresos} onChange={(e) => setOtrosIngresos(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Otros descuentos</Label>
              <Input type="number" min={0} value={otrosDescuentos} onChange={(e) => setOtrosDescuentos(e.target.value)} />
            </div>
            <div className="space-y-2 md:col-span-2">
              <Label>Base SS manual (si config = personalizada)</Label>
              <Input type="number" min={0} value={baseSSManual} onChange={(e) => setBaseSSManual(e.target.value)} />
            </div>
          </div>

          <div>
            <h4 className="mb-3 text-sm font-medium">Conceptos a calcular</h4>
            <p className="mb-4 text-xs text-muted-foreground">
              Los conceptos se cargan desde la configuración activa del tenant. Solo se calculan los que active con horas mayores a cero.
            </p>
            {loadingConceptos ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
                <Loader2 className="h-4 w-4 animate-spin" />
                Cargando conceptos...
              </div>
            ) : conceptosHoras.length === 0 ? (
              <p className="text-sm text-muted-foreground">No hay conceptos configurados para este periodo.</p>
            ) : (
              <div className="space-y-4">
                {conceptosPorGrupo.extra.length > 0 && (
                  <div>
                    <h5 className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Horas extras</h5>
                    {renderConceptos(conceptosPorGrupo.extra)}
                  </div>
                )}
                {conceptosPorGrupo.recargo.length > 0 && (
                  <div>
                    <h5 className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Recargos</h5>
                    {renderConceptos(conceptosPorGrupo.recargo)}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={loading || loadingConceptos} onClick={() => void ejecutar(true)}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Play className="mr-2 h-4 w-4" />}
              Simular
            </Button>
            <Button disabled={loading || loadingConceptos} onClick={() => void ejecutar(false)}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Calculator className="mr-2 h-4 w-4" />}
              Calcular y guardar
            </Button>
          </div>
        </CardContent>
      </Card>

      <CalculoNominaResultado resultado={resultado} />
    </div>
  );

}
