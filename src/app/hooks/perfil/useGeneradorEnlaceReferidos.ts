import { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { generarEnlaceConAttribution, buildReferralShareUrl, type ReferralAttributionResult } from '@/app/services/referralAttributionService';

export function useGeneradorEnlaceReferidos() {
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
            toast.success(response.msg || 'Enlace de referido generado correctamente.');
        } catch (error) {
            toast.error(error instanceof Error ? error.message : 'No fue posible generar el enlace de referido.');
        } finally {
            setLoading(false);
        }
    };

    return { emailCliente, setEmailCliente, loading, result, generatedLink, handleGenerate };
}
