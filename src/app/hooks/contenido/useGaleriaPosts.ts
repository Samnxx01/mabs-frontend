/**
 * Carga de la galería pública de posts.
 */
import { useState, useEffect, useCallback } from 'react';
import type { GalleryPost } from '@/types/posts';
import { postsService } from '@/app/services/postsService';

export function useGaleriaPosts() {
    const [posts, setPosts] = useState<GalleryPost[]>([]);
    const [loading, setLoading] = useState(true);

    const loadPosts = useCallback(async () => {
        try {
            setLoading(true);
            const data = await postsService.getPosts();
            setPosts(data);
        } catch (error) {
            console.error('Error al cargar posts:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadPosts();
    }, [loadPosts]);

    return { posts, loading };
}
