import { CronosSyncLimitesSection } from './CronosSyncLimitesSection';
import { useCallback, useEffect, useMemo, useState } from 'react';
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
import { CronosSyncJerarquiaDestinosEditor } from './CronosSyncJerarquiaDestinosEditor';
import { CronosSyncSeguimientoReplica } from './CronosSyncSeguimientoReplica';
import type { SeguimientoReplicaEstado } from '@/app/presentation/pages/admin/hooks/useSeguimientoReplica';
import { useConfigsReplica } from '@/app/presentation/pages/admin/hooks/useConfigsReplica';
import { validarDestinosUi } from '@/app/presentation/pages/admin/hooks/destinosReplicaCron';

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
  soloColeccionesSyncGuardadas: true,
  destinosSubidaJerarquia: [],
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
    modoSubidaJerarquia: d.modoSubidaJerarquia === 'full' ? 'full' : 'incremental',
    soloColeccionesSyncGuardadas: d.soloColeccionesSyncGuardadas !== false,
    destinosSubidaJerarquia: Array.isArray(d.destinosSubidaJerarquia) ? d.destinosSubidaJerarquia : [],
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
  // La confirmación no se guarda: hay que darla en cada sesión para activar el interruptor.
  const [destinosConfirmados, setDestinosConfirmados] = useState(false);
  // Corrida de la réplica que trajo la API (la activa o la última guardada); el hook del seguimiento la completa por socket.
  const [seguimientoInicial, setSeguimientoInicial] = useState<SeguimientoReplicaEstado | null>(null);
  const { configs, cargando: cargandoConfigs, error: errorConfigs } = useConfigsReplica(esSuperAdmin);
  // Mientras cargan las conexiones no se pueden resolver los ids: no se muestran errores falsos y no se permite activar.
  const validacionDestinos = useMemo(
    () => (cargandoConfigs
      ? { valido: false, errores: [], global: undefined }
      : validarDestinosUi(form.destinosSubidaJerarquia, configs)),
    [cargandoConfigs, form.destinosSubidaJerarquia, configs],
  );
  const hayDestinos = form.destinosSubidaJerarquia.length > 0;
  const puedeActivarSubida = hayDestinos && validacionDestinos.valido && destinosConfirmados;
  const motivoBloqueoSubida = !hayDestinos
    ? 'Agrega al menos una BD productiva → BD backup para poder activarla.'
    : !validacionDestinos.valido
      ? 'Corrige los destinos marcados en rojo.'
      : 'Confirma la vista previa de los destinos.';

  const cargar = useCallback(async () => {
    if (!esSuperAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await tenantDbService.obtenerCronSyncHijosSettings();
      setForm(mapApiToForm(res.data));
      const corrida = res.data.ejecucionActivaSubida ?? res.data.ultimaEjecucionSubida ?? null;
      setSeguimientoInicial(corrida ? { run: corrida, viva: Boolean(res.data.ejecucionActivaSubida) } : null);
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
    if ((form.habilitadoSubidaJerarquia || hayDestinos) && !validacionDestinos.valido) {
      toast.warning('Revisa los destinos de la copia hijo → padre: hay campos inválidos.');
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
        soloColeccionesSyncGuardadas: form.soloColeccionesSyncGuardadas,
        destinosSubidaJerarquia: form.destinosSubidaJerarquia.map((d) => ({ ...d, backupDbName: d.backupDbName.trim() })),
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

          <CronosSyncJerarquiaDestinosEditor
            configs={configs}
            cargando={cargandoConfigs}
            error={errorConfigs}
            destinos={form.destinosSubidaJerarquia}
            validacion={validacionDestinos}
            confirmado={destinosConfirmados}
            disabled={editDisabled}
            onChange={(destinosSubidaJerarquia) => {
              setDestinosConfirmados(false);
              setForm((f) => ({ ...f, destinosSubidaJerarquia }));
            }}
            onConfirmadoChange={setDestinosConfirmados}
          />

          {!hayDestinos && <CronosSyncJerarquiaDestinosSection />}

          <CronosSyncJerarquiaToggleSection
            habilitadoSubidaJerarquia={form.habilitadoSubidaJerarquia}
            puedeActivar={puedeActivarSubida}
            motivoBloqueo={motivoBloqueoSubida}
            disabled={editDisabled}
            onChange={(valor) => cambiarEstado('habilitadoSubidaJerarquia', valor, valor ? 'Copia hijo → padre seleccionada como activa' : 'Copia hijo → padre seleccionada como inactiva')}
          />

          <CronosSyncSeguimientoReplica inicial={seguimientoInicial} />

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

          <CronosSyncHijosHelpSection />
        </>
      )}
    </div>
  );
}
