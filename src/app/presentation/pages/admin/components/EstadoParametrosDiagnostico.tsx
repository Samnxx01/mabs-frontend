import React, { useEffect, useState } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import { consultarConfiguracionDiagnostico, type ConfiguracionDiagnostico } from '@/app/services/configuracionDiagnosticoService';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const etiquetas: Record<string, string> = {
  DIAGNOSTICO_BACKEND_URL: 'Backend del diagnóstico', DIAGNOSTICO_FRONTEND_URL: 'Frontend del diagnóstico',
  DIAGNOSTICO_ENTORNO: 'Entorno del diagnóstico', DIAGNOSTICOS_OFUSCADOS: 'Ocultación de detalles técnicos',
};
const estados = { ACTIVO: 'Activo', INACTIVO: 'Inactivo', SIN_CONFIGURAR: 'Sin parametrizar', INVALIDO: 'Valor inválido' };

export default function EstadoParametrosDiagnostico({ actualizacion }: { actualizacion?: number }): React.ReactElement | null {
  const { user } = useAuth();
  const [datos, setDatos] = useState<ConfiguracionDiagnostico | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let vigente = true;
    if (!user) { setDatos(null); return; }
    setError(false);
    void consultarConfiguracionDiagnostico().then(data => { if (vigente) setDatos(data); })
      .catch(() => { if (vigente) { setDatos(null); setError(true); } });
    return () => { vigente = false; };
  }, [user?.correo, actualizacion]);
  if (!user || (datos && !datos.puedeEditar)) return null;
  return <Card>
    <CardHeader><CardTitle className="text-base">Estado de parámetros del diagnóstico</CardTitle></CardHeader>
    <CardContent>
      <p className="mb-3 text-xs text-muted-foreground">Fuente: apisdominios. Consulta de los valores guardados, sin usar el respaldo de la env.</p>
      {error ? <p role="alert" className="text-sm text-destructive">No se pudieron consultar los parámetros del diagnóstico.</p>
        : !datos ? <p role="status" className="text-sm text-muted-foreground">Consultando parámetros…</p>
        : !datos.estadosParametros?.length ? <p className="text-sm text-muted-foreground">El backend no devolvió los estados de parametrización.</p>
        : <dl className="divide-y">
          {datos.estadosParametros.map(parametro => <div key={parametro.nombre} className="flex items-start justify-between gap-4 py-3">
            <div className="min-w-0">
              <dt className="text-sm font-medium">{etiquetas[parametro.nombre] || parametro.nombre}</dt>
              <dd className="mt-1 break-all text-xs text-muted-foreground">
                {parametro.valor === null ? 'Sin registro en apisdominios'
                  : parametro.nombre === 'DIAGNOSTICOS_OFUSCADOS' ? (parametro.valor === 'true' ? 'Detalles ocultos' : parametro.valor === 'false' ? 'Detalles visibles' : parametro.valor)
                    : parametro.valor}
              </dd>
            </div>
            <Badge variant="outline" className="shrink-0">{estados[parametro.estado]}</Badge>
          </div>)}
        </dl>}
    </CardContent>
  </Card>;
}
