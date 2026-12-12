import React from 'react';
import { type PublicidadForm, type DiapositivaForm } from '@/app/presentation/components/admin/publicidadFormTypes';
import { type RouteCatalogItem } from '@/app/services/routeService';
import { MAX_IMAGENES_PUBLICIDAD, MAX_DIAPOSITIVAS_PUBLICIDAD } from '@/app/services/contenidoDestacadoService';
import { NONE_VALUE, emptyDiapositiva } from '../publicidadPanelTipos';

type Opciones = {
  form: PublicidadForm;
  setForm: React.Dispatch<React.SetStateAction<PublicidadForm>>;
  setSuccess: (mensaje: string) => void;
  setError: (mensaje: string) => void;
  setPrioridadTocada: (tocada: boolean) => void;
  currentFormRoutes: RouteCatalogItem[];
  securityRoutes: RouteCatalogItem[];
};

/** Edición de los campos del formulario: texto, imágenes, diapositivas del carrusel y rutas elegidas. */
export function useCamposPublicidad({ form, setForm, setSuccess, setError, setPrioridadTocada, currentFormRoutes, securityRoutes }: Opciones) {
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setSuccess('');
    // Escribir el orden a mano desactiva la sugerencia automática.
    if (name === 'prioridad') setPrioridadTocada(true);
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const seleccionados = Array.from(e.target.files || []);
    setSuccess('');

    if (seleccionados.length > MAX_IMAGENES_PUBLICIDAD) {
      setError(`Se permiten maximo ${MAX_IMAGENES_PUBLICIDAD} imagenes por registro.`);
      setForm((prev) => ({ ...prev, imgs: seleccionados.slice(0, MAX_IMAGENES_PUBLICIDAD) }));
      return;
    }

    setError('');
    setForm((prev) => ({ ...prev, imgs: seleccionados }));
  };

  const quitarImagenSeleccionada = (indice: number): void => {
    setForm((prev) => ({ ...prev, imgs: prev.imgs.filter((_, i) => i !== indice) }));
  };

  // ── Diapositivas del carrusel ───────────────────────────────────────────────
  const agregarDiapositiva = (): void => {
    setSuccess('');
    setForm((prev) => (
      prev.diapositivas.length >= MAX_DIAPOSITIVAS_PUBLICIDAD
        ? prev
        : { ...prev, diapositivas: [...prev.diapositivas, { ...emptyDiapositiva }] }
    ));
  };

  const actualizarDiapositiva = (indice: number, cambios: Partial<DiapositivaForm>): void => {
    setSuccess('');
    setForm((prev) => ({
      ...prev,
      diapositivas: prev.diapositivas.map((diapo, i) => (i === indice ? { ...diapo, ...cambios } : diapo)),
    }));
  };

  const quitarDiapositiva = (indice: number): void => {
    setForm((prev) => ({ ...prev, diapositivas: prev.diapositivas.filter((_, i) => i !== indice) }));
  };

  /** Con diapositivas cargadas, la imagen la aporta cada una, no el registro. */
  const usaDiapositivas = form.presentacion === 'CARRUSEL' && form.diapositivas.length > 0;

  const selectedRouteValue = form.routeIds[0] || NONE_VALUE;

  const selectRoute = (routeId: string): void => {
    setSuccess('');
    const route = currentFormRoutes.find((item) => item.iud === routeId);
    setForm((prev) => ({
      ...prev,
      routeIds: route ? [route.iud] : [],
      routePaths: route ? [route.path] : [],
    }));
  };

  const selectSeccionRuta = (routeId: string): void => {
    setSuccess('');
    const route = securityRoutes.find((item) => item.iud === routeId);
    setForm((prev) => ({
      ...prev,
      seccionRutaId: route ? route.iud : '',
      seccionPath: route ? route.path : '',
    }));
  };

  const selectButtonLinkRoute = (routeId: string): void => {
    setSuccess('');
    const route = securityRoutes.find((item) => item.iud === routeId);
    setForm((prev) => ({
      ...prev,
      buttonLink: route ? route.path : '',
    }));
  };

  return {
    handleChange,
    handleFileChange,
    quitarImagenSeleccionada,
    agregarDiapositiva,
    actualizarDiapositiva,
    quitarDiapositiva,
    usaDiapositivas,
    selectedRouteValue,
    selectRoute,
    selectSeccionRuta,
    selectButtonLinkRoute,
  };
}
