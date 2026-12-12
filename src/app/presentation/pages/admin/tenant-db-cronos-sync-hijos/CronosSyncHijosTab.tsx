import { CronosSyncLimitesSection } from './CronosSyncLimitesSection';
import { toast } from 'react-toastify';
import { Loader2 } from 'lucide-react';

import type { CronSyncHijosSettings } from '@/app/services/tenantDbService';

import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

import { CronosSyncHijosHeader } from './CronosSyncHijosHeader';
import { CronosSyncHijosToggleSection } from './CronosSyncHijosToggleSection';
import { CronosSyncHijosScheduleSection } from './CronosSyncHijosScheduleSection';
import { CronosSyncHijosOptionsSection } from './CronosSyncHijosOptionsSection';
import { CronosSyncHijosFooterActions } from './CronosSyncHijosFooterActions';
import { CronosSyncHijosHelpSection } from './CronosSyncHijosHelpSection';

import { CronosSyncJerarquiaIntro } from './CronosSyncJerarquiaIntro';
import { CronosSyncJerarquiaToggleSection } from './CronosSyncJerarquiaToggleSection';
import { CronosSyncJerarquiaScheduleSection } from './CronosSyncJerarquiaScheduleSection';
import { CronosSyncJerarquiaModoSection } from './CronosSyncJerarquiaModoSection';
import { CronosSyncJerarquiaAlcanceSection } from './CronosSyncJerarquiaAlcanceSection';
import { CronosSyncJerarquiaDestinosSection } from './CronosSyncJerarquiaDestinosSection';
import { CronosSyncSeguimientoSection } from './CronosSyncSeguimientoSection';
import { useCronSyncHijos } from './useCronSyncHijos';

export interface CronosSyncHijosTabProps {
  esSuperAdmin: boolean;
}

export default function CronosSyncHijosTab({ esSuperAdmin }: CronosSyncHijosTabProps) {
  const { loading, saving, form, setForm, guardar } = useCronSyncHijos(esSuperAdmin);

  const cambiarEstado = <K extends keyof CronSyncHijosSettings,>(campo: K, valor: CronSyncHijosSettings[K], mensaje: string) => {
    if (form[campo] === valor) return;
    setForm((actual) => ({ ...actual, [campo]: valor }));
    toast.info(mensaje + '. Cambio pendiente: pulsa Guardar configuración para aplicarlo.', { toastId: 'cron-estado-' + campo });
  };

  const editDisabled = !esSuperAdmin || loading || saving;

  if (!esSuperAdmin) {
    return (
      <Card className="mt-4">
        <CardContent className="py-10 text-center text-sm text-muted-foreground">
          Solo usuarios con alcance tenantSuperAdmin pueden ver y editar la configuración Cronos sync hijos.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="mt-4 space-y-6">
      <CronosSyncHijosHeader />

      {loading ? (
        <div className="flex justify-center py-16">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      ) : (
        <>
          <CronosSyncHijosToggleSection
            habilitado={form.habilitado}
            disabled={editDisabled}
            onHabilitadoChange={(valor) => cambiarEstado('habilitado', valor, valor ? 'Copia padre → hijos seleccionada como activa' : 'Copia padre → hijos seleccionada como inactiva')}
          />

          <CronosSyncHijosScheduleSection
            cronExpresion={form.cronExpresion}
            disabled={editDisabled}
            onCronExpresionChange={(cronExpresion) => setForm((f) => ({ ...f, cronExpresion }))}
          />

          <CronosSyncHijosOptionsSection
            incluirColeccionesAutoSync={form.incluirColeccionesAutoSync}
            disabled={editDisabled}
            onIncluirAutoSyncChange={(incluirColeccionesAutoSync) =>
              cambiarEstado('incluirColeccionesAutoSync', incluirColeccionesAutoSync, incluirColeccionesAutoSync ? 'Se incluirán colecciones con auto-sync' : 'Se excluirán colecciones con auto-sync')
            }
          />

          <Separator className="my-2" />

          <CronosSyncJerarquiaIntro />

          <CronosSyncJerarquiaDestinosSection
            origenes={form.origenesSubidaJerarquia}
            disabled={editDisabled}
            onChange={(origenesSubidaJerarquia) => setForm((f) => ({ ...f, origenesSubidaJerarquia }))}
          />

          <CronosSyncJerarquiaToggleSection
            habilitadoSubidaJerarquia={form.habilitadoSubidaJerarquia}
            disabled={editDisabled}
            onChange={(valor) => cambiarEstado('habilitadoSubidaJerarquia', valor, valor ? 'Copia hijo → padre seleccionada como activa' : 'Copia hijo → padre seleccionada como inactiva')}
          />

          <CronosSyncJerarquiaScheduleSection
            cronExpresionSubidaJerarquia={form.cronExpresionSubidaJerarquia}
            zonaHoraria={form.zonaHoraria}
            onZonaHorariaChange={(zonaHoraria) => setForm((f) => ({ ...f, zonaHoraria }))}
            disabled={editDisabled}
            onChange={(cronExpresionSubidaJerarquia) =>
              setForm((f) => ({ ...f, cronExpresionSubidaJerarquia }))
            }
          />

          <CronosSyncJerarquiaModoSection
            modoSubidaJerarquia={form.modoSubidaJerarquia}
            disabled={editDisabled}
            onChange={(valor) => cambiarEstado('modoSubidaJerarquia', valor, 'Modo de copia seleccionado: ' + valor)}
          />

          <CronosSyncJerarquiaAlcanceSection
            soloColeccionesSyncGuardadas={form.soloColeccionesSyncGuardadas}
            disabled={editDisabled}
            onChange={(soloColeccionesSyncGuardadas) =>
              cambiarEstado('soloColeccionesSyncGuardadas', soloColeccionesSyncGuardadas, soloColeccionesSyncGuardadas ? 'Se copiarán solo las colecciones configuradas' : 'Se copiarán todas las colecciones permitidas')
            }
          />

          <CronosSyncLimitesSection
            form={form} disabled={editDisabled}
            onChange={(campo, valor) => setForm((actual) => ({ ...actual, [campo]: valor }))}
          />

          <CronosSyncHijosFooterActions
            actualizadoEl={form.actualizadoEl}
            saving={saving}
            disabled={editDisabled}
            onGuardar={guardar}
          />

          <CronosSyncSeguimientoSection disabled={editDisabled} />

          <CronosSyncHijosHelpSection />
        </>
      )}
    </div>
  );
}
