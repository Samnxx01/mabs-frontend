import { useContactoPublico } from '@/app/hooks/contenido-publico/useContactoPublico';
import React from 'react';
import { ArrowRight, Mail, MapPin, Phone, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';

export default function Contacto(): React.ReactElement {
    const { info, loading } = useContactoPublico();
    const contactMethods = [
        { icon: <Phone className="h-6 w-6 text-primary" />, title: 'Llamanos', value: info.phone },
        { icon: <Mail className="h-6 w-6 text-primary" />, title: 'Escribenos', value: info.email },
        { icon: <MapPin className="h-6 w-6 text-primary" />, title: 'Visitanos', value: info.address }
    ].filter((method) => loading || method.value);

    return (
        <div className="container mx-auto py-8 lg:py-16">
            <div className="text-center mb-12">
                <h1 className="text-4xl font-bold mb-4">Contactanos</h1>
                <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                    Tienes alguna pregunta? Estamos aqui para ayudarte a escalar tu red de referidos.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                {contactMethods.map((method, index) => (
                    <div key={index} className="flex flex-col items-center justify-center p-6 bg-card rounded-lg shadow-sm border border-border/40 transition-transform hover:-translate-y-1">
                        <div className="mb-4 bg-primary/10 p-3 rounded-full">{method.icon}</div>
                        <h3 className="text-xl font-semibold mb-2">{method.title}</h3>
                        <div className="text-muted-foreground text-center font-medium">
                            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : method.value}
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-card text-card-foreground rounded-lg shadow-sm p-8 border">
                    <div className="p-3">
                        <h3 className="text-2xl font-semibold mb-6">Nuestro Boletin</h3>
                        <p className="text-muted-foreground mb-6">Suscribete para recibir noticias sobre nuevas funciones.</p>
                        <div className="flex w-full items-center space-x-2">
                            <Input type="email" placeholder="Ingresa tu email" className="flex-1" />
                            <Button size="icon"><ArrowRight className="h-4 w-4" /></Button>
                        </div>
                    </div>
                </div>

                {info.mapUrl && (
                    <div className="h-96 md:h-full min-h-[300px] rounded-lg overflow-hidden shadow-sm border bg-muted">
                        <iframe
                            src={info.mapUrl}
                            width="100%" height="100%" style={{ border: 0 }}
                            allowFullScreen loading="lazy" title="Ubicacion"
                        />
                    </div>
                )}
            </div>
        </div>
    );
}

// PR hecho por Gustavo Pereira el 13-02-2026
