import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import AuditoriaCrudButton from '@/app/presentation/components/auditoria/AuditoriaCrudButton';

export type AuditoriaFormSpec = { entidad: string; entidadId?: string; titulo?: string; recursoEnVivo?: string };

/** Contenedor bajo el botón «Ayuda» del formulario: recibe el botón de auditoría del registro en edición. */
export function AuditoriaFormSlotHost({ id }: { id: string }): React.ReactElement {
  return <div data-auditoria-slot={id} className="flex justify-end" />;
}

/** Botón de auditoría (historial del CRUD) del registro seleccionado, bajo el botón «Ayuda». */
export function AuditoriaFormButton({ spec }: { spec: AuditoriaFormSpec }): React.ReactElement {
  return (
    <AuditoriaCrudButton
      compact={false}
      entidad={spec.entidad}
      entidadId={spec.entidadId}
      titulo={spec.titulo ?? 'Auditoría'}
      recursoEnVivo={spec.recursoEnVivo}
    />
  );
}

/** Para formularios autónomos: monta el botón en el slot del panel contenedor (si existe). */
export function AuditoriaFormPortal({ spec }: { spec: AuditoriaFormSpec }): React.ReactElement | null {
  const marcador = useRef<HTMLSpanElement>(null);
  const [destino, setDestino] = useState<Element | null>(null);
  useEffect(() => {
    setDestino(marcador.current?.closest('[data-gobernanza-panel]')?.querySelector('[data-auditoria-slot]') ?? null);
  }, []);
  return <><span ref={marcador} hidden />{destino ? createPortal(<AuditoriaFormButton spec={spec} />, destino) : <AuditoriaFormButton spec={spec} />}</>;
}
