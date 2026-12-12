/**
 * Carga de la galería pública de posts.
 */
import { useState, useEffect } from 'react';
import type { GalleryPost } from '@/types/posts';
import { postsService } from '@/app/services/postsService';

export function useGaleriaPosts() {
    const [posts, setPosts] = useState<GalleryPost[]>([]);
    const [loading, setLoading] = useState(true);

    // La carga solo ocurre al montar y `loading` nace en true, así que vive entera dentro del efecto.
    useEffect(() => {
        const loadPosts = async (): Promise<void> => {
            try {
                const data = await postsService.getPosts();
                setPosts(data);
            } catch (error) {
                console.error('Error al cargar posts:', error);
            } finally {
                setLoading(false);
            }
        };
        void loadPosts();
    }, []);

    return { posts, loading };
}
