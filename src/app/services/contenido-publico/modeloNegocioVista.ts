/** Valores de respaldo y adaptacion del banner compartidos por vista y previsualizacion. */
import { urlImagenBanner, type ModeloNegocioBanner } from '@/app/services/modeloNegocioService';


/** Lo que muestra el banner en cada campo que la parametrización deje vacío. */
export const BANNER_RESPALDO: ModeloNegocioBanner = {
    badge: 'Programa de Afiliados',
    titulo: 'Transforma tu Pasión en Ganancias',
    descripcion: '¿Te encanta el maquillaje y sueñas con tener tu propio negocio? Únete a nuestro programa de afiliados y obtén comisiones atractivas, capacitación constante y acceso a productos de éxito.',
    textoBoton: 'Quiero Unirme',
    imagen: '/assets/images/banner.jpg',
};


/** Posición predeterminada del botón sobre la imagen: abajo al centro. */
export const POSICION_BOTON = { botonX: 50, botonY: 95 };


/** Completa los campos vacíos del banner; lo usan la página pública y la vista previa del admin. */
export const resolverBannerFinal = (banner?: ModeloNegocioBanner) => ({
    badge: banner?.badge || BANNER_RESPALDO.badge,
    titulo: banner?.titulo || BANNER_RESPALDO.titulo,
    descripcion: banner?.descripcion || BANNER_RESPALDO.descripcion,
    textoBoton: banner?.textoBoton || BANNER_RESPALDO.textoBoton,
    imagen: urlImagenBanner(banner?.imagen || BANNER_RESPALDO.imagen),
    imagenModo: banner?.imagenModo,
    ajusteImagen: banner?.ajusteImagen,
    sobreImagen: banner?.sobreImagen,
    botonX: banner?.botonX ?? POSICION_BOTON.botonX,
    botonY: banner?.botonY ?? POSICION_BOTON.botonY,
});
