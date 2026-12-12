import { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { actualizarPoliticaBypassRoles, type PoliticaBypassFiltrosQuery } from '@/app/services/politicaBypassService';

/** Gestiona borrador y guardado de roles para el alcance seleccionado. */
export function usePoliticaBypassRoles({ alcance, roles, scope, onSaved }: { alcance: string; roles: string[]; scope: PoliticaBypassFiltrosQuery; onSaved: () => void }) {
  const [draft, setDraft] = useState(roles.join(', '));
  const [saving, setSaving] = useState(false);
  const enCurso = useRef(false);
  const claveScope = JSON.stringify([alcance, scope.tenantSuperAdminId, scope.tenantGlobalId, scope.usuarioId, scope.apisDominiosId]);
  const scopeActual = useRef(claveScope);
  useEffect(() => { scopeActual.current = claveScope; }); // Última versión, guardada en un efecto y no durante el render.

  // Depende del contenido y no de la referencia: una recarga en vivo no borra lo escrito si los roles no cambiaron.
  const rolesTexto = roles.join(', ');
  const [claveDraft, setClaveDraft] = useState({ rolesTexto, claveScope });
  if (claveDraft.rolesTexto !== rolesTexto || claveDraft.claveScope !== claveScope) {
    setClaveDraft({ rolesTexto, claveScope });
    setDraft(rolesTexto);
  }

  const guardar = async () => {
    if (enCurso.current) return;
    enCurso.current = true;
    const scopeGuardado = claveScope;
    const parsed = draft
      .split(/[,;\s]+/)
      .map((r) => r.trim().toUpperCase())
      .filter(Boolean);
    setSaving(true);
    try {
      await actualizarPoliticaBypassRoles(alcance, parsed, scope);
      if (scopeActual.current !== scopeGuardado) return;
      toast.success(`Roles actualizados para ${alcance}`);
      onSaved();
    } catch (e: unknown) {
      if (scopeActual.current !== scopeGuardado) return;
      const msg = e instanceof Error ? e.message : 'Error al guardar roles';
      toast.error(msg);
    } finally {
      enCurso.current = false;
      setSaving(false);
    }
  };

  return { draft, setDraft, saving, guardar };
}
