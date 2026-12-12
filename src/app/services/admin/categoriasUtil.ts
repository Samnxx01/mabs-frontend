export interface Categoria {
    id: string;
    nombre: string;
    imagen: string | File;
    nivel: number;
    destacado: boolean;
    imagenPreview?: string | null;
}

export type ModoCategoria = 'add' | 'edit';

/** Categorías de ejemplo con las que arranca la pantalla (todavía no hay API de categorías). */
export const CATEGORIAS_INICIALES: Categoria[] = [
    { id: '#ce8d812a', nombre: 'Muñeca bebé', imagen: '/assets/images/categories/muneca.png', nivel: 1, destacado: false },
    { id: '#4c9681ac', nombre: 'Regalo de cumpleaños', imagen: '/assets/images/categories/regalo-cumple.png', nivel: 1, destacado: true },
    { id: '#f7b1da64', nombre: 'Cosméticos', imagen: '/assets/images/categories/cosmeticos.png', nivel: 1, destacado: true },
    { id: '#c8305a8a', nombre: 'Regalo de pareja', imagen: '/assets/images/categories/regalo-pareja.png', nivel: 1, destacado: true },
    { id: '#e6d2c2e3', nombre: 'Aparatos', imagen: '/assets/images/categories/aparatos.png', nivel: 1, destacado: true },
    { id: '#96c813a8', nombre: 'Moda masculina', imagen: '/assets/images/categories/moda-masculina.png', nivel: 1, destacado: true },
    { id: '#76f4a1dd', nombre: 'Moda femenina', imagen: '/assets/images/categories/moda-femenina.png', nivel: 1, destacado: false }
];

/** Categoría en blanco con identificador hexadecimal provisional. */
export const crearCategoriaVacia = (): Categoria => ({
    id: '#' + Math.random().toString(16).slice(2, 10),
    nombre: '',
    imagen: '',
    nivel: 1,
    destacado: false,
    imagenPreview: null,
});

/** Copia editable con la vista previa de la imagen ya guardada. */
export const categoriaParaEdicion = (categoria: Categoria): Categoria => ({
    ...categoria,
    imagenPreview: typeof categoria.imagen === 'string' ? categoria.imagen : null,
});

export const filtrarCategorias = (categorias: Categoria[], query: string): Categoria[] =>
    categorias.filter((categoria) => categoria.nombre.toLowerCase().includes(query.toLowerCase()));

export const quitarCategoria = (categorias: Categoria[], id: string): Categoria[] =>
    categorias.filter((c) => c.id !== id);

export const fijarDestacado = (categorias: Categoria[], id: string, destacado: boolean): Categoria[] =>
    categorias.map((c) => (c.id === id ? { ...c, destacado } : c));

/** Agrega la categoría nueva o reemplaza la editada. */
export const guardarCategoria = (categorias: Categoria[], categoria: Categoria, modo: ModoCategoria): Categoria[] =>
    modo === 'add' ? [...categorias, categoria] : categorias.map((c) => (c.id === categoria.id ? categoria : c));
