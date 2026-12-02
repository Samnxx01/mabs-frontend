/**
 * Servicio de tokenización de tarjetas en Wompi (llamada directa del navegador con la llave pública).
 * Qué hace: envía los datos de la tarjeta a `<WOMPI_API_BASE_URL>/tokens/cards` por el cliente HTTP único (axiosClient) y devuelve la respuesta cruda.
 * Por qué aquí: antes la URL estaba escrita en los hooks de pago; ahora vive en config/integracionesExternas.ts y el interceptor
 * de api.ts valida el host contra la lista de dominios permitidos (apisdominios) antes de enviar.
 * Los hooks siguen validando el estado HTTP y construyendo sus mensajes de error.
 * EN: Card tokenization service for Wompi; URL comes from config and the host is validated by the HTTP client interceptor.
 */
import { axiosClient } from '@/app/services/api';
import { WOMPI_API_BASE_URL } from '@/app/config/integracionesExternas';

/** Datos de la tarjeta que pide Wompi para tokenizar. EN: Card data Wompi requires. */
export interface TarjetaWompiPayload {
    number?: string;
    cvc?: string;
    exp_month?: string;
    exp_year?: string;
    card_holder?: string;
}

/** Tokeniza una tarjeta; no lanza por estado HTTP (el llamador lo valida). EN: Tokenizes a card; does not throw on HTTP status. */
export const tokenizarTarjetaWompi = (payload: TarjetaWompiPayload, llavePublica: string) =>
    axiosClient.post(`${WOMPI_API_BASE_URL}/tokens/cards`, payload, {
        headers: { Authorization: `Bearer ${llavePublica}` },
        validateStatus: () => true,
    });
