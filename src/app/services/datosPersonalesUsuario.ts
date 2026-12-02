/**
 * Forma y presentación de los datos de contacto e identificación que el backend entrega SOLO a quien tiene derecho
 * (`incluir=datosPersonales`). El frontend no decide quién los ve: si no llegan, muestra «—».
 * No se guardan en storage ni se escriben en consola.
 * EN: Shape and display of the personal data the backend only sends to entitled actors.
 */
export interface DatosPersonalesUsuario {
    nombre?: string | null;
    apellido?: string | null;
    tipoDocumento?: string | null;
    numeroDocumento?: string | null;
    prefijo?: string | null;
    telefono?: string | null;
    direccion?: string | null;
    ciudad?: string | null;
    departamento?: string | null;
    pais?: string | null;
    fechaRegistro?: string | null;
}

/** Textos listos para las columnas. EN: Display strings for the table columns. */
export interface ColumnasPersonales {
    nombre: string;
    documento: string;
    telefono: string;
    direccion: string;
    ubicacion: string;
    registro: string;
}

const VACIO = '—';
const unir = (partes: Array<string | null | undefined>, separador = ' '): string => partes.filter(Boolean).join(separador) || VACIO;

/** Columnas a partir de los datos personales (o del nombre público si no llegan). EN: Builds the columns. */
export const columnasPersonales = (
    datos?: DatosPersonalesUsuario | null,
    respaldo?: { nombre?: string | null; apellido?: string | null },
): ColumnasPersonales => {
    const fecha = datos?.fechaRegistro ? new Date(datos.fechaRegistro) : null;
    return {
        nombre: datos ? unir([datos.nombre, datos.apellido]) : unir([respaldo?.nombre, respaldo?.apellido]),
        documento: unir([datos?.tipoDocumento, datos?.numeroDocumento]),
        telefono: datos?.telefono ? unir([datos.prefijo, datos.telefono]) : VACIO,
        direccion: datos?.direccion || VACIO,
        ubicacion: unir([datos?.ciudad, datos?.departamento, datos?.pais], ', '),
        registro: fecha && !Number.isNaN(fecha.getTime()) ? fecha.toLocaleDateString('es-CO') : VACIO,
    };
};
