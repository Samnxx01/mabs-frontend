import type { PendingProductMedia } from '@/app/services/admin/gestionProductosMediaService';
import * as productoMedia from '@/app/services/admin/gestionProductosMediaService';

import { PLACEHOLDER, ProductRow, isBlobUrl } from "@/app/services/admin/gestionProductosDatosService";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
type MediaContext = { form: ProductRow; MAX_PRODUCT_IMAGES: number };
const mediaRowId = (item: {
    iud?: string;
    _id?: string;
    url?: string;
}): string => String(item.iud || item._id || item.url || '');

export function useProductoMedia({ form, MAX_PRODUCT_IMAGES }: MediaContext) {

    const [pendingMedia, setPendingMedia] = useState<PendingProductMedia[]>([]);

    const [removedMediaIds, setRemovedMediaIds] = useState<string[]>([]);

    useEffect(() => () => {
        pendingMedia.forEach((item) => {
            if (isBlobUrl(item.previewUrl))
                URL.revokeObjectURL(item.previewUrl);
        });
    }, [pendingMedia]);

    const clearMediaSelection = (): void => {
        pendingMedia.forEach((item) => {
            if (isBlobUrl(item.previewUrl))
                URL.revokeObjectURL(item.previewUrl);
        });
        setPendingMedia([]);
        setRemovedMediaIds([]);
    };

    const activeExistingImages = (media: ProductRow['media'] = []): NonNullable<ProductRow['media']> => (media || []).filter((item) => item.tipo === 'image' && !removedMediaIds.includes(mediaRowId(item)));

    const activeExistingVideos = (media: ProductRow['media'] = []): NonNullable<ProductRow['media']> => (media || []).filter((item) => item.tipo === 'video' && !removedMediaIds.includes(mediaRowId(item)));

    const pendingImagesCount = pendingMedia.filter((item) => item.kind === 'image').length;

    const pendingVideosCount = pendingMedia.filter((item) => item.kind === 'video').length;

    const totalImagesCount = (media: ProductRow['media'] = []): number => activeExistingImages(media).length + pendingImagesCount;

    const totalVideosCount = (media: ProductRow['media'] = []): number => activeExistingVideos(media).length + pendingVideosCount;

    const remainingImageSlots = (media: ProductRow['media'] = []): number => Math.max(0, MAX_PRODUCT_IMAGES - totalImagesCount(media));

    const markMediaForRemoval = (mediaId: string): void => {
        if (!mediaId)
            return;
        setRemovedMediaIds((prev) => (prev.includes(mediaId) ? prev : [...prev, mediaId]));
    };

    const removePendingMedia = (pendingId: string): void => {
        setPendingMedia((prev) => {
            const target = prev.find((item) => item.id === pendingId);
            if (target && isBlobUrl(target.previewUrl))
                URL.revokeObjectURL(target.previewUrl);
            return prev.filter((item) => item.id !== pendingId);
        });
    };

    const imagenUrlInputValue = (imagen: string): string => {
        if (pendingImagesCount > 0)
            return '';
        if (imagen === PLACEHOLDER || isBlobUrl(imagen))
            return '';
        return imagen;
    };

    const onProductMediaFilesChange = async (files?: FileList | File[] | null): Promise<void> => {
        const { accepted, errors } = await productoMedia.seleccionarMediaProducto(files, remainingImageSlots(form.media), totalVideosCount(form.media) >= 1 ? 0 : 1, MAX_PRODUCT_IMAGES);
        errors.forEach(message => toast.error(message));
        if (!accepted.length)
            return;
        setPendingMedia((prev) => [...prev, ...accepted]);
        toast.success(accepted.length === 1
            ? 'Archivo listo para subir al guardar.'
            : `${accepted.length} archivos listos para subir al guardar.`);
    };
    return {
        pendingMedia,
        setPendingMedia,
        removedMediaIds,
        setRemovedMediaIds,
        clearMediaSelection,
        activeExistingImages,
        activeExistingVideos,
        pendingImagesCount,
        pendingVideosCount,
        totalImagesCount,
        totalVideosCount,
        remainingImageSlots,
        markMediaForRemoval,
        removePendingMedia,
        imagenUrlInputValue,
        onProductMediaFilesChange,
    };
}
