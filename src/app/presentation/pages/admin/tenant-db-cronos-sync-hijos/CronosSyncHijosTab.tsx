import { CronosSyncLimitesSection } from './CronosSyncLimitesSection';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Loader2 } from 'lucide-react';

import {
  tenantDbService,
  type CronSyncHijosSettings,
} from '@/app/services/tenantDbService';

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

const DEFAULT_FORM: CronSyncHijosSettings = {
  limiteOperacionSegundos: 30,
  limiteCorridaMinutos: 10,
  limiteLatenciaNodeMs: 200,
  habilitado: false,
  cronExpresion: '0 3 * * *',
  incluirColeccionesAutoSync: false,
  habilitadoSubidaJerarquia: false,
  cronExpresionSubidaJerarquia: '0 4 * * *',
  modoSubidaJerarquia: 'incremental',
  origenesSubidaJerarquia: [],
  soloColeccionesSyncGuardadas: true,
  zonaHoraria: 'America/Bogota',
  actualizadoEl: null,
};

function mapApiToForm(d: CronSyncHijosSettings): CronSyncHijosSettings {
  return {
    limiteOperacionSegundos: d.limiteOperacionSegundos ?? 30,
    limiteCorridaMinutos: d.limiteCorridaMinutos ?? 10,
    limiteLatenciaNodeMs: d.limiteLatenciaNodeMs ?? 200,
    habilitado: d.habilitado,
    cronExpresion: d.cronExpresion,
    incluirColeccionesAutoSync: d.incluirColeccionesAutoSync,
    habilitadoSubidaJerarquia: d.habilitadoSubidaJerarquia ?? false,
    cronExpresionSubidaJerarquia: d.cronExpresionSubidaJerarquia ?? '0 4 * * *',
    modoSubidaJerarquia: d.modoSubidaJerarquia ?? 'incremental',
    origenesSubidaJerarquia: d.origenesSubidaJerarquia ?? [],
    soloColeccionesSyncGuardadas: d.soloColeccionesSyncGuardadas !== false,
    zonaHoraria: d.zonaHoraria || 'America/Bogota',
    actualizadoEl: d.actualizadoEl ?? null,
  };
}

export interface CronosSyncHijosTabProps {
  esSuperAdmin: boolean;
}

export default function CronosSyncHijosTab({ esSuperAdmin }: CronosSyncHijosTabProps) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<CronSyncHijosSettings>(DEFAULT_FORM);

  const cargar = useCallback(async () => {
    if (!esSuperAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await tenantDbService.obtenerCronSyncHijosSettings();
      setForm(mapApiToForm(res.data));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'No se pudo cargar la configuración';
      toast.error(msg);
      setForm(DEFAULT_FORM);
    } finally {
      setLoading(false);
    }
  }, [esSuperAdmin]);

  useEffect(() => {
    void cargar();
  }, [cargar]);

  const guardar = async () => {
    if (!esSuperAdmin) return;
    const limites = [
      [form.limiteOperacionSegundos, 1, 300],
      [form.limiteCorridaMinutos, 1, 120],
      [form.limiteLatenciaNodeMs, 50, 5000],
    ];
    if (limites.some(([valor, min, max]) => !Number.isInteger(valor) || valor < min || valor > max)) {
      toast.warning('Revisa los l\u00edmites de copia: deben ser enteros dentro de los rangos indicados.');
      return;
    }
    setSaving(true);
    try {
      const res = await tenantDbService.guardarCronSyncHijosSettings({
        limiteOperacionSegundos: form.limiteOperacionSegundos,
        limiteCorridaMinutos: form.limiteCorridaMinutos,
        limiteLatenciaNodeMs: form.limiteLatenciaNodeMs,
        habilitado: form.habilitado,
        cronExpresion: form.cronExpresion.trim(),
        incluirColeccionesAutoSync: form.incluirColeccionesAutoSync,
        habilitadoSubidaJerarquia: form.habilitadoSubidaJerarquia,
        cronExpresionSubidaJerarquia: form.cronExpresionSubidaJerarquia.trim(),
        modoSubidaJerarquia: form.modoSubidaJerarquia,
        origenesSubidaJerarquia: form.origenesSubidaJerarquia,
        soloColeccionesSyncGuardadas: form.soloColeccionesSyncGuardadas,
        zonaHoraria: form.zonaHoraria,
      });
      toast.success(res.msg ?? 'Configuración guardada');
      setForm(mapApiToForm(res.data));
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Error al guardar';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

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
