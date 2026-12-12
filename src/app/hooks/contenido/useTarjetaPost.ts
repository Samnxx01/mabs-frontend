/**
 * Estado de la tarjeta de publicación: «me gusta» local, imagen visible y archivos por tipo.
 */
import { useState } from 'react';
import { type GalleryPost, FileType } from '@/types/posts';

export function useTarjetaPost(post: GalleryPost) {
    // Las publicaciones aún no traen contadores del backend: se parte de 0 (el «me gusta» es solo de esta vista).
    const [likes, setLikes] = useState(0);
    const [liked, setLiked] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);

    const handleLike = () => {
        if (liked) {
            setLikes(likes - 1);
        } else {
            setLikes(likes + 1);
        }
        setLiked(!liked);
    };

    const imageFiles = post.files.filter(f => f.type === FileType.IMAGE);
    const videoFiles = post.files.filter(f => f.type === FileType.VIDEO);

    return { likes, liked, handleLike, currentImageIndex, setCurrentImageIndex, imageFiles, videoFiles };
}
