import type React from 'react';
import { useState } from 'react';
import { useListadoModalPost } from '@/app/presentation/pages/admin/hooks/useListadoModalPost';
import { getParametrizableListarPostPaginado, postParametrizableGuardarContenidoPost } from '@/app/services/admin/postsParametrizablesService';
import {
    construirFormDataPost,
    esMediaDePostPermitida,
    postEstaCompleto,
    POST_FORMULARIO_VACIO,
    type PostFormulario,
    type PostListado,
} from '@/app/services/admin/postsParametrizablesUtil';
import { leerArchivoComoDataUrl } from '@/app/services/archivos/leerArchivoComoDataUrl';

/** Estado y acciones de la pantalla de posts parametrizables: listado paginado y alta de un post. */
export function usePostsParametrizables() {
    const [error, setError] = useState('');
    const [form, setForm] = useState<PostFormulario>(POST_FORMULARIO_VACIO);
    const [submitting, setSubmitting] = useState(false);
    const [openModal, setOpenModal] = useState(false);

    // Listado paginado en el servidor; recargar conserva la página.
    const listado = useListadoModalPost<PostListado>(getParametrizableListarPostPaginado, {
        tamano: 12,
        alFallar: (err) => setError((err as Error)?.message || 'Error al cargar datos'),
    });
    const fetchData = async () => { setError(''); listado.recargar(); };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setForm({ ...form, [e.target.name]: e.target.value });
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        if (!file) {
            setForm(prev => ({ ...prev, file: null, filePreview: null }));
            return;
        }
        if (!esMediaDePostPermitida(file)) {
            alert('Solo se permiten imágenes (JPEG, PNG, GIF, WEBP) o videos (MP4, WEBM)');
            return;
        }
        leerArchivoComoDataUrl(file, (filePreview) => {
            setForm(prev => ({ ...prev, file, filePreview }));
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            if (!postEstaCompleto(form)) {
                setError('Todos los campos obligatorios deben estar completos');
                setSubmitting(false);
                return;
            }
            await postParametrizableGuardarContenidoPost(construirFormDataPost(form));
            setForm(POST_FORMULARIO_VACIO);
            setOpenModal(false);
            await fetchData();
        } catch (err) {
            setError((err as Error).message || 'Error al guardar');
        } finally {
            setSubmitting(false);
        }
    };

    return {
        listado,
        data: listado.filas,
        loading: listado.cargando,
        error,
        form,
        submitting,
        openModal,
        setOpenModal,
        handleChange,
        handleFileChange,
        handleSubmit,
    };
}
