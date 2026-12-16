import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { generarEnlaceConAttribution, buildShortAttributionUrl, type ReferralAttributionResult } from '@/app/services/referralAttributionService';

type LinkDestination = 'home' | 'productos' | 'referidos';

export function useGeneradorEnlaceVentas({ originId = null }: { originId?: string | null } = {}) {
    const [emailCliente, setEmailCliente] = useState('');
    const [destination, setDestination] = useState<LinkDestination>(originId ? 'productos' : 'home');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState<ReferralAttributionResult | null>(null);

    const originType = originId ? 'producto' : 'membresia';

    useEffect(() => {
        setDestination(originId ? 'productos' : 'home');
    }, [originId]);

    const generatedLink = useMemo(() => {
        if (!result?.codigoReferido) return '';
        return buildShortAttributionUrl(result.codigoReferido, destination);
    }, [destination, result]);

    const handleGenerate = async (): Promise<void> => {
        setLoading(true);
        try {
            const response = await generarEnlaceConAttribution({
                emailCliente: emailCliente.trim() || undefined,
                originType,
                originId: originId || undefined,
                redirectTo: destination,
                attributionSource: 'generador_enlace_ventas',
            });

            setResult(response);
            toast.success(response.msg || 'Enlace de venta con attribution generado correctamente.');
        } catch (error) {
            const message = error instanceof Error
                ? error.message
                : 'No fue posible generar el enlace de venta con attribution.';
            toast.error(message);
        } finally {
            setLoading(false);
        }
    };

    return { emailCliente, setEmailCliente, loading, result, generatedLink, handleGenerate, destination, setDestination, originType };
}
