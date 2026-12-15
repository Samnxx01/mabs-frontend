import { useModeloNegocioPublico } from '@/app/hooks/contenido-publico/useModeloNegocioPublico';


import ModeloNegocioVista from './components/ModeloNegocioVista';


export default function ModeloNegocio() {
    const { contenido } = useModeloNegocioPublico();
    if (!contenido) return <div className="min-h-screen bg-background" />;

    return <ModeloNegocioVista contenido={contenido} />;
}
