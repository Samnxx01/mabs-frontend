import { useState } from 'react';
import { History, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import AuditoriaCrudModal from '@/app/presentation/components/auditoria/AuditoriaCrudModal';

/**
 * Página principal registrable en el catálogo de rutas dinámicas.
 * Nombre del componente en Gestión de Rutas: AuditoriaCrudPage
 */
export default function AuditoriaCrudPage(): React.ReactElement {
  const [entidad, setEntidad] = useState('REGLA_CONTABLE');
  const [entidadId, setEntidadId] = useState('');
  const [consulta, setConsulta] = useState<{ entidad: string; entidadId: string } | null>(null);

  const consultar = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    const entidadNormalizada = entidad.trim().toUpperCase().replace(/\s+/g, '_');
    const idNormalizado = entidadId.trim();
    if (!entidadNormalizada || !idNormalizado) return;
    setConsulta({ entidad: entidadNormalizada, entidadId: idNormalizado });
  };

  return (
    <main className="mx-auto w-full max-w-6xl space-y-5 p-3 text-foreground sm:p-6">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
          <History className="h-7 w-7 text-primary" />
          Auditoría de formularios
        </h1>
        <p className="text-sm text-foreground/75">
          Consulta las acciones registradas por cada CRUD, limitadas al tenant de la sesión actual.
        </p>
      </header>

      <Card className="border-primary/25 bg-primary/5">
        <CardHeader>
          <CardTitle className="text-lg text-foreground">Buscar historial</CardTitle>
          <CardDescription className="text-primary">
            Indica el código técnico de la entidad y el identificador del registro.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] md:items-end" onSubmit={consultar}>
            <div className="space-y-2">
              <Label htmlFor="auditoria-entidad">Entidad</Label>
              <Input
                id="auditoria-entidad"
                value={entidad}
                onChange={(event) => setEntidad(event.target.value)}
                placeholder="Ej: REGLA_CONTABLE"
                className="border-primary/35 text-foreground"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="auditoria-entidad-id">ID del registro</Label>
              <Input
                id="auditoria-entidad-id"
                value={entidadId}
                onChange={(event) => setEntidadId(event.target.value)}
                placeholder="ObjectId o identificador persistido"
                className="border-primary/35 text-foreground"
                required
              />
            </div>
            <Button type="submit" className="w-full md:w-auto">
              <Search className="mr-2 h-4 w-4" /> Consultar auditoría
            </Button>
          </form>

          <div className="mt-5 rounded-md border border-primary/20 bg-background/60 p-3 text-xs text-foreground/75">
            Entidades disponibles inicialmente: REGLA_CONTABLE, TIPO_REGLA_CONTABLE,
            AMBITO_REGLA_CONTABLE, TARIFA_REGLA_CONTABLE, METODO_PAGO y METODO_PAGO_CATALOGO.
          </div>
        </CardContent>
      </Card>

      <AuditoriaCrudModal
        open={Boolean(consulta)}
        onOpenChange={(open) => { if (!open) setConsulta(null); }}
        entidad={consulta?.entidad || ''}
        entidadId={consulta?.entidadId}
        titulo={consulta ? `Auditoría · ${consulta.entidad}` : 'Auditoría'}
      />
    </main>
  );
}
