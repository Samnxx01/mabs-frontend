import { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import {
    generarEnlaceConAttribution,
    buildReferralShareUrl,
    type ReferralAttributionResult,
} from '@/app/services/referralAttributionService';

/** Avisos que cada pantalla muestra al generar el enlace. */
export interface MensajesEnlaceReferido {
    exito: string;
    error: string;
}

/**
 * Genera un enlace de referido (checkout de membresía) con su sesión de atribución y conserva el resultado.
 * @param mensajes Textos de éxito (si el servidor no envía uno) y de error.
 */
export function useGenerarEnlaceReferido(mensajes: MensajesEnlaceReferido) {
    const [emailCliente, setEmailCliente] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<ReferralAttributionResult | null>(null);

    const generatedLink = useMemo(() => (result ? buildReferralShareUrl(result, 'referidos') : ''), [result]);

    const handleGenerate = async (): Promise<void> => {
        setLoading(true);
        try {
            const response = await generarEnlaceConAttribution({
                emailCliente: emailCliente.trim() || undefined,
                originType: 'membresia',
                redirectTo: 'referidos',
            });
            setResult(response);
            toast.success(response.msg || mensajes.exito);
        } catch (error) {
            toast.error(error instanceof Error ? error.message : mensajes.error);
        } finally {
            setLoading(false);
        }
    };

    return { emailCliente, setEmailCliente, loading, result, generatedLink, handleGenerate };
}
