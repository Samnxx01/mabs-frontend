import { Briefcase, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import ParametrizacionModeloNegocio from './ParametrizacionModeloNegocio';

/** Página dedicada para parametrizar el contenido público de /modelo-negocio. */
export default function GestionModeloNegocio() {
    return (
        <div className="space-y-4 p-4 md:p-6">
            <Card className="shadow-lg border-border">
                <CardHeader className="flex flex-row items-start justify-between gap-4">
                    <div className="space-y-1">
                        <CardTitle className="flex items-center gap-2">
                            <Briefcase className="h-5 w-5 text-primary" />
                            Modelo de Negocio
                        </CardTitle>
                        <CardDescription>
                            Administra los textos, pasos y botones que se muestran en la página pública.
                        </CardDescription>
                    </div>
                    <Button asChild variant="outline" size="sm">
                        <Link to="/modelo-negocio" target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="mr-2 h-4 w-4" /> Ver página
                        </Link>
                    </Button>
                </CardHeader>
                <CardContent>
                    <ParametrizacionModeloNegocio />
                </CardContent>
            </Card>
        </div>
    );
}
