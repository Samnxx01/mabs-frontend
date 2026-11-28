import Precarga from '@/app/presentation/components/common/Precarga';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { List, Loader2, RotateCcw, Settings2, Wand2 } from 'lucide-react';
import type { FieldSpec, NvlGlobalItem } from '../../parametrizacionCatologTenantDatos';
import type { ParametrizacionCatologTenantEstado } from '@/app/presentation/pages/admin/hooks/useParametrizacionCatologTenant';

export type PropsCampo = { ctx: ParametrizacionCatologTenantEstado; field: FieldSpec; eid: string };

/** Componente de campo «secuencia-nvl»: valor calculado por contador y validación de la secuencia. */
export function CampoSecuenciaNvl({ ctx, field, eid }: PropsCampo): React.ReactElement {
  const { getField, openNvlSequenceModal, nvlSequenceLoading } = ctx;
  return (
    <div className="flex items-center gap-3">
      <Input value={getField(eid, field.name)} type="number" readOnly className="bg-muted text-muted-foreground"
        placeholder={field.placeholder || 'Calculada por contador'} />
      <Button type="button" variant="outline" className="shrink-0 gap-2"
        onClick={() => void openNvlSequenceModal(eid)} disabled={nvlSequenceLoading}>
        {nvlSequenceLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <List className="h-4 w-4" />}
        Validar secuencia
      </Button>
    </div>
  );
}

/**
 * Componente de campo «select-nvl-catalogo». Mismo origen que el modal «Catálogo NVL guardado»: GET catálogo
 * `generacionGlobalNvlRoles`, enriquecido con secuencia/security del contador cuando existe parametrización.
 */
export function CampoSelectNvl({ ctx, field, eid }: PropsCampo): React.ReactElement {
  const {
    getField, setField, getSortedNvlGlobales, nvlGlobalListData, nvlGlobalListLoading, nvlSequenceState,
    canManageGlobalNvlState, currentRetryCount,
  } = ctx;
  const value = getField(eid, field.name);
  const sortedExisting = getSortedNvlGlobales(nvlGlobalListData);
  const regs = nvlSequenceState?.registros ?? [];
  const regByParentId = new Map<string, (typeof regs)[number]>();
  for (const reg of regs) {
    if (reg.estado === false) continue;
    const pid = String(reg.nvlGeneracionGlobal || '').trim();
    if (pid && !regByParentId.has(pid)) regByParentId.set(pid, reg);
  }

  const parametrizados: NvlGlobalItem[] = sortedExisting.map((parent) => {
    const id = String(parent?.iud || parent?._id || '').trim();
    const reg = id ? regByParentId.get(id) : undefined;
    if (!reg) return parent;
    const seq = Number(reg.secuencia ?? 0);
    return {
      ...parent,
      orden: seq,
      secuencia: seq,
      securityPlatform: typeof reg.securityPlatform === 'boolean' ? reg.securityPlatform : parent.securityPlatform,
      configNvlGlobalId: String(reg._id || reg.iud || parent.configNvlGlobalId || ''),
    };
  });

  const parametrizadosOptionIds = new Set(
    parametrizados.map((row) => String(row?.iud || row?._id || '').trim()).filter(Boolean),
  );

  const nvlTrim = String(value || '').trim();
  const keyTrim = String(getField(eid, 'generation_tenant') || '').trim();
  const matchedParam = parametrizados.find(
    (row) => String(row?.nvl ?? '').trim() === nvlTrim && String(row?.generation_tenant ?? '').trim() === keyTrim,
  );
  /** Radix Select exige que `value` exista como SelectItem; si no, el trigger queda vacio. */
  const matchedIdRaw = matchedParam ? String(matchedParam.iud || matchedParam._id || '').trim() : '';
  const selectNvlControlled = matchedIdRaw && parametrizadosOptionIds.has(matchedIdRaw) ? matchedIdRaw : '__manual';

  const displaySeqRow = selectNvlControlled !== '__manual'
    ? parametrizados.find((item) => String(item?.iud || item?._id || '') === selectNvlControlled)
    : matchedParam;
  const secuencia = displaySeqRow?.orden != null && String(displaySeqRow.orden).trim() !== ''
    ? Number(displaySeqRow.orden)
    : null;

  const applyExistingNvlToForm = (row: NvlGlobalItem): void => {
    const idRow = row?.iud || row?._id;
    setField(eid, 'nvl', String(row?.nvl ?? '').trim());
    setField(eid, 'generation_tenant', String(row?.generation_tenant ?? '').trim());
    setField(eid, 'nombre', String(row?.nombre ?? '').trim());
    setField(eid, 'descripcion', String(row?.descripcion ?? '').trim());
    if (row?.orden != null && String(row?.orden ?? '').trim() !== '') setField(eid, 'orden', String(row?.orden ?? ''));
    if (typeof row?.securityPlatform === 'boolean') setField(eid, 'securityPlatform', row.securityPlatform ? 'true' : 'false');
    if (idRow) setField(eid, '__nvlSeleccionTemplate', String(idRow));
  };

  return (
    <div className="space-y-1.5">
      <Select
        value={selectNvlControlled}
        onValueChange={(val) => {
          if (!val || val === '__manual') {
            setField(eid, '__nvlSeleccionTemplate', '');
            return;
          }
          const row = parametrizados.find((item) => String(item?.iud || item?._id || '') === val);
          if (row) applyExistingNvlToForm(row);
        }}
        disabled={nvlGlobalListLoading}
      >
        <SelectTrigger className="w-full">
          <SelectValue
            placeholder={
              nvlGlobalListLoading
                ? <Precarga variante="linea" mensaje="Cargando catalogo de niveles" />
                : parametrizados.length === 0
                  ? 'Sin niveles en el catálogo. Pulsa «Actualizar lista» o abre Parametrizar.'
                  : 'Elige un NVL del catálogo (mismo listado que el modal) u otro / nuevo nivel'
            }
          />
        </SelectTrigger>
        <SelectContent className="max-h-72">
          <SelectItem value="__manual">
            Otro / nuevo nivel (definelo con Parametrizar en la barra de acciones del formulario)
          </SelectItem>
          {parametrizados.map((item) => {
            const id = String(item?.iud || item?._id || '');
            if (!id) return null;
            const seq = item?.orden != null ? Number(item.orden) : null;
            return (
              <SelectItem key={`p-${id}`} value={id}>
                <span className="font-medium">NVL {String(item?.nvl ?? '?')}</span>
                {seq != null && Number.isFinite(seq) ? <span> · sec. {seq}</span> : null}
                {' · '}
                <span className="font-mono text-xs">{String(item?.generation_tenant ?? '') || '—'}</span>
                {item?.nombre ? <span> — {String(item.nombre)}</span> : null}
              </SelectItem>
            );
          })}
        </SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground leading-relaxed">
        {secuencia != null && Number.isFinite(secuencia) ? (
          <>
            Contador en parametrización (secuencia) <span className="font-semibold">{secuencia}</span>
            {canManageGlobalNvlState ? (
              <> · Reintentos en flujo (límite del contador) <span className="font-semibold">{currentRetryCount}</span></>
            ) : null}
          </>
        ) : (
          <>
            Listado = catálogo <code className="rounded bg-muted px-1 text-[11px]">generacionGlobalNvlRoles</code>{' '}
            (como en Parametrizar). La <span className="font-medium">secuencia</span> aparece cuando existe parametrización en{' '}
            <code className="rounded bg-muted px-1 text-[11px]">generacionglobalnvlrolesconfigs</code>.
            {canManageGlobalNvlState ? (
              <> Reintentos en flujo (límite global) <span className="font-semibold">{currentRetryCount}</span>.</>
            ) : null}
          </>
        )}
      </p>
    </div>
  );
}

/** Barra «parametrizar-nvl»: reintentos, modal de parametrización y refresco de la lista. */
export function BarraParametrizarNvl({ ctx }: { ctx: ParametrizacionCatologTenantEstado }): React.ReactElement {
  const {
    selectedEndpoint, canManageGlobalNvlState, openRetryModal, retryModalLoading, openNvlModal, nvlModalLoading,
    fetchNvlGlobalList, nvlGlobalListLoading,
  } = ctx;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-background px-3 py-3">
      {canManageGlobalNvlState ? (
        <Button type="button" variant="outline" className="shrink-0 gap-2"
          onClick={() => void openRetryModal(selectedEndpoint.id)} disabled={retryModalLoading}>
          <Settings2 className="h-4 w-4" />
          Reintentos
        </Button>
      ) : null}
      <Button type="button" variant="outline" className="shrink-0 gap-2"
        onClick={() => void openNvlModal(selectedEndpoint.id)} disabled={nvlModalLoading || !canManageGlobalNvlState}>
        {nvlModalLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
        Parametrizar
      </Button>
      <Button type="button" variant="ghost" size="sm" className="shrink-0 gap-1 text-xs"
        onClick={() => void fetchNvlGlobalList()} disabled={nvlGlobalListLoading}>
        {nvlGlobalListLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <RotateCcw className="h-3 w-3" />}
        Actualizar lista (GET catalogo)
      </Button>
    </div>
  );
}
