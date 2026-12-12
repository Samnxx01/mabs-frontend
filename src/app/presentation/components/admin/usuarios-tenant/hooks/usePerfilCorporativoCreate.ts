import { useEffect, useState, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { cargarCatalogosPerfilCorporativo, crearPerfilCorporativo } from '@/app/services/perfilCorporativoService';
import { useAjustarAlCambiar } from '@/app/hooks/useAjustarAlCambiar';
import {
  PERFIL_CORPORATIVO_VACIO,
  sociedadesUnicas,
  type DireccionCatalogo,
  type PerfilCorporativoForm,
  type RepresentanteCatalogo,
  type SociedadCatalogo,
} from '@/app/services/perfilCorporativoFormulario';

/**
 * Catálogos, formulario y alta del perfil corporativo.
 * @param open Al abrir carga los catálogos; al cerrar descarta el borrador.
 * @param onClose Se llama tras crear el perfil.
 */
export function usePerfilCorporativoCreate(open: boolean, onClose: () => void) {
  const [form, setForm] = useState<PerfilCorporativoForm>(PERFIL_CORPORATIVO_VACIO);
  const [submitting, setSubmitting] = useState(false);
  const [representantes, setRepresentantes] = useState<RepresentanteCatalogo[]>([]);
  const [tiposSociedad, setTiposSociedad] = useState<SociedadCatalogo[]>([]);
  const [direcciones, setDirecciones] = useState<DireccionCatalogo[]>([]);
  const [loadingCatalogos, setLoadingCatalogos] = useState(false);

  // Al cerrar se descarta el borrador; al abrir se enciende la carga de catálogos (durante el render, no en el efecto).
  useAjustarAlCambiar([open], () => {
    if (!open) setForm(PERFIL_CORPORATIVO_VACIO);
    else setLoadingCatalogos(true);
  }, { incluirMontaje: true });

  useEffect(() => {
    if (!open) return;

    cargarCatalogosPerfilCorporativo()
      .then((catalogos) => {
        setRepresentantes(catalogos.representantes);
        setTiposSociedad(catalogos.tiposSociedad);
        setDirecciones(catalogos.direcciones);
      })
      .catch((error: unknown) => {
        console.error('Error cargando catalogos corporativos:', error);
        toast.error('No se pudieron cargar los catálogos del perfil corporativo');
      })
      .finally(() => setLoadingCatalogos(false));
  }, [open]);

  const updateField = (field: keyof PerfilCorporativoForm, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await crearPerfilCorporativo({ ...form });

      if (res.ok) {
        toast.success(res.msg || 'Perfil corporativo creado correctamente');
        onClose();
      } else {
        toast.error(res.msg || 'No se pudo crear el perfil corporativo');
      }
    } catch (error: unknown) {
      console.error('Error creando perfil corporativo:', error);
      toast.error((error as { message?: string } | null | undefined)?.message || 'Error creando perfil corporativo');
    } finally {
      setSubmitting(false);
    }
  };

  return {
    form,
    updateField,
    handleSubmit,
    submitting,
    loadingCatalogos,
    representantes,
    direcciones,
    tiposSociedadUnicos: sociedadesUnicas(tiposSociedad),
  };
}
