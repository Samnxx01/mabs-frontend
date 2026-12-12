/** Datos del formulario de un post parametrizable. */
export interface PostFormulario {
    tittle: string;
    subtittle: string;
    body: string;
    price: string;
    buttonText: string;
    buttonLink: string;
    file: File | null;
    filePreview: string | null;
}

/** Fila del listado de publicaciones tal como la devuelve el servidor. */
export interface PostListado {
    tittle?: string;
    subtittle?: string;
    body?: string;
    price?: string | number;
    buttonText?: string;
    buttonLink?: string;
    estado?: boolean | string;
    creadoEl?: string;
    creador?: { correo?: string; rol?: string };
    tipo?: string;
    mimetype?: string;
}

export const POST_FORMULARIO_VACIO: PostFormulario = {
    tittle: '',
    subtittle: '',
    body: '',
    price: '',
    buttonText: '',
    buttonLink: '',
    file: null,
    filePreview: null,
};

const TIPOS_MEDIA_PERMITIDOS = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/webm'];

/** Indica si el archivo es una imagen o video admitido para un post. */
export const esMediaDePostPermitida = (file: Pick<File, 'type'>): boolean => TIPOS_MEDIA_PERMITIDOS.includes(file.type);

/** Título, cuerpo y archivo son obligatorios. */
export const postEstaCompleto = (form: PostFormulario): boolean =>
    Boolean(form.tittle.trim() && form.body.trim() && form.file);

/** Cuerpo multipart del post; los campos opcionales vacíos no se envían. */
export const construirFormDataPost = (form: PostFormulario): FormData => {
    const formData = new FormData();
    formData.append('tittle', form.tittle);
    formData.append('subtittle', form.subtittle);
    formData.append('body', form.body);
    if (form.price) formData.append('price', form.price);
    if (form.buttonText) formData.append('buttonText', form.buttonText);
    if (form.buttonLink) formData.append('buttonLink', form.buttonLink);
    if (form.file) formData.append('file', form.file);
    return formData;
};
