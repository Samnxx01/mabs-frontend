/**
 * Tipos de archivo soportados en los posts
 */
export enum FileType {
    IMAGE = 'image',
    VIDEO = 'video',
    PDF = 'pdf',
    OTHER = 'other'
}

/**
 * Modelo de archivo adjunto en un post
 */
export interface FileModel {
    type: FileType;
    url: string;
}

/**
 * Modelo principal de un post de galería
 */
export interface GalleryPost {
    id: string;
    userId: string;
    groupId: string;
    title: string;
    description: string;
    files: FileModel[];
    createdAt: string; // ISO 8601 date string
}

/**
 * Convierte una cadena a FileType
 */
export const fileTypeFromString = (type: string): FileType => {
    switch (type) {
        case 'image':
            return FileType.IMAGE;
        case 'video':
            return FileType.VIDEO;
        case 'pdf':
            return FileType.PDF;
        default:
            return FileType.OTHER;
    }
};

/**
 * Convierte FileModel desde el formato del API
 */
export const fileModelFromMap = (map: Record<string, unknown>): FileModel => {
    return {
        type: fileTypeFromString(map.type as string),
        url: map.url as string,
    };
};

/**
 * Convierte GalleryPost desde el formato del API
 */
export const galleryPostFromMap = (map: Record<string, unknown>): GalleryPost => {
    /** Texto del valor o vacío si es nulo (equivale a `valor?.toString() || ''`). */
    const aTexto = (valor: unknown): string => (valor == null ? '' : String(valor));
    return {
        id: aTexto(map.id),
        userId: aTexto(map.user),
        groupId: aTexto(map.group),
        title: map.title as string,
        description: map.description as string,
        files: (map.files as Array<Record<string, unknown>> | undefined)?.map(fileModelFromMap) || [],
        createdAt: map.created_at as string,
    };
};
