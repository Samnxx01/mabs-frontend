import Precarga from '@/app/presentation/components/common/Precarga';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2 } from 'lucide-react';
import type { ContenedorParametrizacionEstado } from '@/app/presentation/pages/admin/hooks/useContenedorParametrizacion';

/** Sección de contenedores de tenant (ContenedorSelectorTenantCard); solo pinta con el estado que le entrega `useContenedorParametrizacion`. */
export function ContenedorSelectorTenantCard({ estado }: { estado: ContenedorParametrizacionEstado }): React.ReactElement {
  const { handleTenantChange, tenantLabel, tenants, tenantId, cargandoInicial } = estado;
  return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Tenant</CardTitle>
        </CardHeader>
        <CardContent>
          {cargandoInicial ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span className="text-sm"><Precarga variante="linea" mensaje="Cargando tenants" /></span>
            </div>
          ) : (
            <div className="flex items-end gap-4 flex-wrap">
              <div className="flex-1 min-w-[260px]">
                <Label className="mb-1.5 block text-sm">Selecciona un tenant global</Label>
                <Select value={tenantId} onValueChange={handleTenantChange}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona un tenant…" />
                  </SelectTrigger>
                  <SelectContent>
                    {tenants.map((t) => (
                      <SelectItem key={t.iud} value={t.iud}>
                        <span className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${t.estado ? 'bg-success' : 'bg-muted-foreground'}`} />
                          {t.corporativo?.razon_social || t.corporativo?.titulo || t.iud}
                          {t.corporativo?.nit_ruc_rtn && (
                            <span className="text-xs text-muted-foreground">— {t.corporativo.nit_ruc_rtn}</span>
                          )}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              {tenantId && (
                <Badge variant="outline" className="text-primary border-primary/20 bg-primary/10">
                  {tenantLabel}
                </Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>
  );
}
