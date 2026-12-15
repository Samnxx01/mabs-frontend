/** Estado local y seleccion de medios de PostCard; no persiste likes ni realiza consultas. */
import { useState } from 'react';
import { FileType, type GalleryPost } from '@/types/posts';

export function usePostCard(post: GalleryPost) {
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

    
    return { likes, liked, currentImageIndex, setCurrentImageIndex, handleLike, imageFiles, videoFiles };
}
