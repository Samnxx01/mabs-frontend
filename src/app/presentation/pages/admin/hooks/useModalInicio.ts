import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { toast } from 'react-toastify';
import { useListadoModalPost } from './useListadoModalPost';
import {
  getParametrizableListarPostPaginado,
  deleteParametrizableEliminarContenido,
  putParametrizableActualizarContenidoPost,
  postParametrizableGuardarContenidoPost,
} from '@/app/services/admin/modalInicioService';
import {
  FORMULARIO_PUBLICIDAD_VACIO,
  TIPOS_ARCHIVO_PUBLICIDAD,
  adaptarPublicidad,
  construirFormDataPublicidad,
  formularioDesdePublicidad,
  validarPublicidad,
  type FormularioPublicidad,
  type ModoPublicidad,
  type Publicidad,
  type PublicidadCruda,
} from '@/app/services/admin/modalInicioUtil';

/**
 * Listado paginado y diálogo de alta, edición y consulta de las publicidades del modal de inicio.
 * @returns Estado de la pantalla y sus manejadores.
 */
export function useModalInicio() {
  const [openDialog, setOpenDialog] = useState<boolean>(false);
  const [dialogType, setDialogType] = useState<ModoPublicidad>('add');
  const [selectedPublicidad, setSelectedPublicidad] = useState<Publicidad | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formData, setFormData] = useState<FormularioPublicidad>(FORMULARIO_PUBLICIDAD_VACIO);

  // Cada apertura o cierre del diálogo, y cada archivo elegido: lo que termine tarde no toca lo actual.
  const aperturaRef = useRef(0);
  const lecturaRef = useRef(0);
  const nuevaApertura = (): void => {
    aperturaRef.current += 1;
    lecturaRef.current += 1;
  };

  // Listado paginado en el servidor; recargar conserva la página.
  const listado = useListadoModalPost<PublicidadCruda>(getParametrizableListarPostPaginado, {
    tamano: 10,
    alFallar: (error) => {
      console.error('Error al cargar publicidades:', error);
      toast.error('Error al cargar las publicidades');
    },
  });
  const loadPublicidades = async (): Promise<void> => { listado.recargar(); };
  const publicidades: Publicidad[] = useMemo(() => {
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || '';
    return listado.filas.map((pub) => adaptarPublicidad(pub, apiBaseUrl));
  }, [listado.filas]);

  const handleAdd = (): void => {
    nuevaApertura();
    setFormData(FORMULARIO_PUBLICIDAD_VACIO);
    setSelectedPublicidad(null);
    setDialogType('add');
    setOpenDialog(true);
  };

  /** Abre el diálogo con los datos de la publicidad, para editar o solo ver. */
  const abrirCon = (publicidad: Publicidad, modo: ModoPublicidad): void => {
    nuevaApertura();
    setFormData(formularioDesdePublicidad(publicidad));
    setSelectedPublicidad(publicidad);
    setDialogType(modo);
    setOpenDialog(true);
  };

  const handleDelete = async (publicidad: Publicidad): Promise<void> => {
    if (!window.confirm('¿Estás seguro de eliminar esta publicidad?')) {
      return;
    }

    try {
      await deleteParametrizableEliminarContenido(publicidad);
      toast.success('Publicidad eliminada exitosamente');
      loadPublicidades();
    } catch (error) {
      console.error('Error al eliminar publicidad:', error);
      toast.error('Error al eliminar la publicidad');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!TIPOS_ARCHIVO_PUBLICIDAD.includes(file.type)) {
      toast.error('Solo se permiten imágenes (JPEG, PNG, GIF, WEBP) o videos (MP4, WEBM)');
      return;
    }

    const lectura = ++lecturaRef.current;
    const reader = new FileReader();
    reader.onload = (event: ProgressEvent<FileReader>): void => {
      if (lectura !== lecturaRef.current) return;
      setFormData((prev) => ({
        ...prev,
        file,
        filePreview: event.target?.result as string,
      }));
    };
    reader.readAsDataURL(file);
  };

  const handleInputChange = (field: keyof FormularioPublicidad, value: string): void => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();

    const errorValidacion = validarPublicidad(formData, dialogType);
    if (errorValidacion) {
      toast.error(errorValidacion);
      return;
    }

    const apertura = aperturaRef.current;
    setIsSubmitting(true);

    try {
      const formDataToSend = construirFormDataPublicidad(formData);

      if (dialogType === 'edit' && selectedPublicidad) {
        await putParametrizableActualizarContenidoPost(selectedPublicidad, formDataToSend);
        toast.success('Publicidad actualizada exitosamente');
      } else {
        await postParametrizableGuardarContenidoPost(formDataToSend);
        toast.success('Publicidad creada exitosamente');
      }

      if (apertura === aperturaRef.current) setOpenDialog(false);
      loadPublicidades();
    } catch (error) {
      console.error('Error al guardar publicidad:', error);
      toast.error((error as { message?: string }).message || 'Error al guardar la publicidad');
    } finally {
      // Siempre: mientras haya un guardado en vuelo, «Guardar» sigue bloqueado y no se duplica el alta.
      setIsSubmitting(false);
    }
  };

  const handleClose = (): void => {
    nuevaApertura();
    setOpenDialog(false);
    setFormData(FORMULARIO_PUBLICIDAD_VACIO);
    setSelectedPublicidad(null);
  };

  return {
    openDialog, dialogType, isSubmitting, formData, publicidades,
    loading: listado.cargando, controles: listado.controles,
    handleAdd,
    handleEdit: (publicidad: Publicidad): void => abrirCon(publicidad, 'edit'),
    handleView: (publicidad: Publicidad): void => abrirCon(publicidad, 'view'),
    handleDelete, handleFileChange, handleInputChange, handleSubmit, handleClose,
  };
}
