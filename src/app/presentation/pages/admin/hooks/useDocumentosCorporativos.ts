import React, { useEffect, useRef, useState } from 'react';
import { toast } from 'react-toastify';
import { format, isValid, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';
import { useEventoRealtime } from '@/app/realtime/useEventoRealtime';
import { getConfigParametrizacionListarDocumentosCoporativa, getConfigParametrizacionListarDocumentosCoporativa2, postConfigParametrizacionGuardarCerficadosCoporativa } from '@/app/services/admin/documentosCorporativosService';

const ITEMS_PER_PAGE = 10;

/** Documento corporativo de la lista, tal como lo devuelve el backend (campos opcionales: la API es laxa). */
export interface DocumentoCorporativoRegistro extends Record<string, unknown> {
  iud?: string;
  _id?: string;
  nombre_documento?: string;
  mimetype?: string;
  usuCreacion?: string;
}

/** Documento abierto en el visor (contenido ya convertido en data URI). */
export interface DocumentoSeleccionado {
  url: string;
  mimetype: string;
  nombre?: string;
}

/** Respuesta del listado de documentos. */
interface DocumentosRespuesta extends Record<string, unknown> {
  documentos?: DocumentoCorporativoRegistro[];
}

/** Extensión en mayúsculas a partir del tipo MIME del documento. */
export const getFileExtension = (mimetype?: string) => mimetype?.split('/')[1]?.toUpperCase() || 'DOC';

/** Fecha larga en español; «-» si falta o no es válida. */
export const formatDate = (dateString?: string) => {
  if (!dateString) return '-';
  const date = parseISO(dateString);
  return isValid(date) ? format(date, "d 'de' MMMM, yyyy", { locale: es }) : '-';
};

/**
 * Estado y acciones de DocumentosCorporativos: lista, vista previa y subida. La lista se relee en silencio
 * cuando cambian los documentos de la cuenta, sin tocar el archivo elegido ni el documento abierto.
 * @returns Datos paginados, banderas de carga, referencias y manejadores que pinta el componente.
 */
export function useDocumentosCorporativos() {
  const [data, setData] = useState<DocumentosRespuesta | null>(null);
  const [loading, setLoading] = useState(true);
  const [viewLoading, setViewLoading] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [file, setFile] = useState<File | null>(null);

  const [isListModalOpen, setIsListModalOpen] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<DocumentoSeleccionado | null>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const res = await getConfigParametrizacionListarDocumentosCoporativa();
      setData(res);
    } catch (err: unknown) {
      console.error(err);
      toast.error('Error al cargar la lista de documentos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- carga asíncrona compartida con acciones y tiempo real: marca la carga al iniciar y escribe el resultado al resolver; el efecto solo dispara la petición (reescribirlo cambiaría cuándo se pide)
    fetchDocuments();
  }, []);

  useEventoRealtime('documentosUsuario', () => {
    void getConfigParametrizacionListarDocumentosCoporativa()
      .then((res) => setData(res))
      .catch(() => undefined);
  });

  const handleViewDocument = async (id: string) => {
    setViewLoading(id);
    try {
      const res = await getConfigParametrizacionListarDocumentosCoporativa2(id);

      if (res?.ok && res.documento) {
        const { data, mimetype, nombre_documento } = res.documento;

        const dataUri = `data:${mimetype};base64,${data}`;

        setSelectedDoc({
          url: dataUri,
          mimetype: mimetype,
          nombre: nombre_documento
        });
      } else {
        toast.error("No se pudo recuperar el contenido del documento.");
      }
    } catch (error) {
      console.error("Error cargando detalle:", error);
      toast.error("Error al cargar el documento.");
    } finally {
      setViewLoading(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) setFile(e.target.files[0]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return toast.error('Selecciona un archivo primero');

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('archivo', file);

      await postConfigParametrizacionGuardarCerficadosCoporativa(formData);

      toast.success('✅ Documento subido exitosamente');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      fetchDocuments();
    } catch (err: unknown) {
      toast.error((err as Error).message || 'Error al subir el documento');
    } finally {
      setSubmitting(false);
    }
  };

  const ultimosDocumentos = data?.documentos?.slice(0, 4) || [];
  const todosDocumentos: DocumentoCorporativoRegistro[] = data?.documentos || [];
  const totalPages = Math.ceil(todosDocumentos.length / ITEMS_PER_PAGE);
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const documentosPaginados = todosDocumentos.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  return {
    loading, viewLoading, submitting, file, fileInputRef, isListModalOpen, setIsListModalOpen, selectedDoc, setSelectedDoc,
    currentPage, setCurrentPage, totalPages, ultimosDocumentos, todosDocumentos, documentosPaginados,
    handleViewDocument, handleFileChange, handleSubmit,
  };
}
