/**
 * Antigüedad legible de una publicación: minutos u horas el primer día y fecha completa a partir de 48 h.
 */
export const formatearAntiguedadPublicacion = (dateString: string, now: Date = new Date()): string => {
    const date = new Date(dateString);
    const diffInHours = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60));

    if (diffInHours < 1) {
        return 'Hace unos minutos';
    } else if (diffInHours < 24) {
        return `Hace ${diffInHours} hora${diffInHours > 1 ? 's' : ''}`;
    } else if (diffInHours < 48) {
        return 'Hace 1 día';
    }
    return date.toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
};
