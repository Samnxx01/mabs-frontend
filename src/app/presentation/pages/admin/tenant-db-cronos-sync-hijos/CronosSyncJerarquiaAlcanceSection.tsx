import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

/** Informa el alcance de la réplica hijo → padre: siempre es un respaldo completo de la BD origen. */
export function CronosSyncJerarquiaAlcanceSection() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">Alcance de colecciones</CardTitle>
        <CardDescription>
          Cada corrida copia todas las colecciones que existan en la BD origen (salvo las internas
          <span className="font-mono"> system.*</span>), incluidas las que se creen después.
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
