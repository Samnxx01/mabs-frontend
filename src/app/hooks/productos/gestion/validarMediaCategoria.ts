/** @module Validacion con aviso de la imagen o video de una categoria. Comun a su creacion y edicion. */
import { toast } from "react-toastify";
import * as productoMedia from '@/app/services/admin/gestionProductosMediaService';
import { mensajeErrorProducto } from "@/app/services/productos/mensajeErrorProducto";

/** Valida imagen/video (máx. 10 s) para media de categoría; retorna null si no pasa. */
export const validarMediaCategoria = async (file?: File): Promise<{
    file: File;
    duracion?: number;
} | null> => {
    try {
        return await productoMedia.validarArchivoCategoria(file);
    }
    catch (error) {
        toast.error(mensajeErrorProducto(error, 'No se pudo validar la duracion del video.'));
        return null;
    }
};
