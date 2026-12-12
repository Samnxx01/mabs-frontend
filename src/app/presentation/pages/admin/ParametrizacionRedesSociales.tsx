import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { REDES_SOCIALES, type RedSocial } from '@/app/services/redesSocialesService';
import { useParametrizacionRedesSociales } from './hooks/useParametrizacionRedesSociales';

const ETIQUETAS: Record<RedSocial, { nombre: string; ejemplo: string }> = {
    facebook: { nombre: 'Facebook', ejemplo: 'https://www.facebook.com/tu-pagina' },
    instagram: { nombre: 'Instagram', ejemplo: 'https://www.instagram.com/tu-usuario' },
    twitter: { nombre: 'X (Twitter)', ejemplo: 'https://x.com/tu-usuario' },
    youtube: { nombre: 'YouTube', ejemplo: 'https://www.youtube.com/@tu-canal' },
    linkedin: { nombre: 'LinkedIn', ejemplo: 'https://www.linkedin.com/company/tu-empresa' },
    whatsapp: { nombre: 'WhatsApp', ejemplo: 'https://wa.me/573001234567' },
};

interface ParametrizacionRedesSocialesProps {
    /** Se invoca tras guardar correctamente (p. ej. para cerrar el modal contenedor). */
    onGuardado?: () => void;
}

/** Parametriza las URL de redes sociales del footer público. Una URL vacía oculta la red. */
export default function ParametrizacionRedesSociales({ onGuardado }: ParametrizacionRedesSocialesProps) {
    const { redes, loading, saving, cambiar, guardar } = useParametrizacionRedesSociales(onGuardado);

    if (loading) {
        return <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin" /></div>;
    }

    return (
        <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
                URL completa (https://…) de cada red. Las que dejes vacías no se muestran en el footer.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
                {REDES_SOCIALES.map((red) => (
                    <div key={red} className="space-y-1">
                        <Label htmlFor={`red-${red}`} className="text-xs text-muted-foreground">
                            {ETIQUETAS[red].nombre}
                        </Label>
                        <Input
                            id={`red-${red}`}
                            type="url"
                            inputMode="url"
                            maxLength={500}
                            placeholder={ETIQUETAS[red].ejemplo}
                            value={redes[red]}
                            onChange={(e) => cambiar(red, e.target.value)}
                        />
                    </div>
                ))}
            </div>
            <div className="flex justify-end">
                <Button type="button" onClick={() => void guardar()} disabled={saving}>
                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                    Guardar redes
                </Button>
            </div>
        </div>
    );
}
