/**
 * Estado del formulario de paleta por ruta y construcción del payload a guardar.
 */
import React, { useState } from 'react';
import {
  DEFAULT_COLORES,
  DEFAULT_IMG_FONDO,
  DEFAULT_BOTONES_CONFIG,
  type PaletaRuta,
  type PaletaRutaColores,
  type ImgFondoConfig,
  type BotonesConfig,
  type RutaInfo,
} from '@/app/services/paletaRutaService';

export interface FormPayload {
  rutaId: string;
  nombre: string;
  activa: boolean;
  colores: PaletaRutaColores;
  imgFondo: ImgFondoConfig;
  botonesConfig: BotonesConfig;
}

/**
 * @param paletaInicial Paleta que se edita; sin ella se parte de los valores por defecto.
 * @param rutasDisponibles Rutas que puede asociar la paleta.
 * @param onGuardar Recibe el payload al enviar el formulario.
 */
export function usePaletaRutaForm(
  paletaInicial: PaletaRuta | undefined,
  rutasDisponibles: RutaInfo[],
  onGuardar: (data: FormPayload) => void,
) {
  const [rutaId, setRutaId] = useState<string>(
    typeof paletaInicial?.rutaId === 'object'
      ? paletaInicial.rutaId._id
      : (paletaInicial?.rutaId as string | undefined) ?? ''
  );
  const [nombre, setNombre] = useState(paletaInicial?.nombre ?? '');
  const [activa, setActiva] = useState(paletaInicial?.activa ?? true);
  const [colores, setColores] = useState<PaletaRutaColores>(
    paletaInicial?.colores ?? { ...DEFAULT_COLORES }
  );
  const [imgFondo, setImgFondo] = useState<ImgFondoConfig>(
    paletaInicial?.imgFondo ?? { ...DEFAULT_IMG_FONDO }
  );
  const [botonesConfig, setBotonesConfig] = useState<BotonesConfig>(
    paletaInicial?.botonesConfig ?? { ...DEFAULT_BOTONES_CONFIG }
  );

  const setColor = (key: keyof PaletaRutaColores) => (color: string) => {
    setColores((prev) => ({ ...prev, [key]: color }));
  };

  const setImgField = <K extends keyof ImgFondoConfig>(
    key: K,
    value: ImgFondoConfig[K]
  ) => {
    setImgFondo((prev) => ({ ...prev, [key]: value }));
  };

  const setBtnField = <K extends keyof BotonesConfig>(
    key: K,
    value: BotonesConfig[K]
  ) => {
    setBotonesConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onGuardar({ rutaId, nombre, activa, colores, imgFondo, botonesConfig });
  };

  const rutaSeleccionada = rutasDisponibles.find((r) => r._id === rutaId);

  return {
    rutaId, setRutaId,
    nombre, setNombre,
    activa, setActiva,
    colores, setColor,
    imgFondo, setImgField,
    botonesConfig, setBtnField,
    rutaSeleccionada,
    handleSubmit,
  };
}
