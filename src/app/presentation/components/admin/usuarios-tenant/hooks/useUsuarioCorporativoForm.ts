import { useState, type ChangeEvent, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { useCierreAltaVigente } from '@/app/hooks/acceso/useCierreAltaVigente';
import { construirAltaCorporativa } from '@/app/services/acceso/altaCorporativa';
import { FORMULARIO_CORPORATIVO_VACIO as EMPTY_FORM, type FormularioAltaCorporativa as FormState } from '@/app/types/acceso/altaCorporativa';
import { esAlcanceCorporativo } from '@/app/services/acceso/alcanceUsuarios';
import type { CreateUsuarioCorporativoData, TenantCorporativoInfo } from '@/app/services/tenantUsuariosService';
import { normalizePublicIdForApi, resolveEntityPublicId } from '@/app/utils/entityPublicId';

interface OpcionesUsuarioCorporativo {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: CreateUsuarioCorporativoData) => Promise<unknown>;
  tenantCorporativo?: TenantCorporativoInfo | null;
  scope: 'SUPER_ADMIN' | 'TENANT_GLOBAL' | 'CORPORATIVO';
}

/**
 * Formulario de alta de usuario corporativo.
 * @param opciones Estado del diálogo, envío, nodo corporativo y alcance.
 */
export function useUsuarioCorporativoForm({ open, onClose, onSubmit, tenantCorporativo, scope }: OpcionesUsuarioCorporativo) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  // Al cerrar el modal se reinicia el formulario (ajuste durante el render, sin efecto).
  const [abiertoPrevio, setAbiertoPrevio] = useState(open);
  if (abiertoPrevio !== open) {
    setAbiertoPrevio(open);
    if (!open) setForm(EMPTY_FORM);
  }

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    setForm(prev => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSelect = (field: keyof FormState) => (value: string) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const capturarCierre = useCierreAltaVigente({ open, onClose });
  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    const cerrarAlConfirmar = capturarCierre();
    e.preventDefault();
    try {
      const payload = construirAltaCorporativa(form);
      if (!esAlcanceCorporativo(scope) && tenantCorporativo) {
        payload.tenantCorporativoId = normalizePublicIdForApi(resolveEntityPublicId(tenantCorporativo));
      }
      const result = await onSubmit(payload);
      if (result) cerrarAlConfirmar();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'No se pudo crear el usuario corporativo.');
    }
  };

  return { form, handleChange, handleSelect, handleSubmit };
}
