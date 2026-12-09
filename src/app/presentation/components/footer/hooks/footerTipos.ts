import { Facebook, Instagram, Twitter, Youtube, Linkedin, MessageCircle } from 'lucide-react';
import { type LucideIcon } from 'lucide-react';
import { type RedSocial } from '@/app/services/redesSocialesService';

/** Tipos, constantes y utilidades de Footer, separados del componente y de su hook. */
export const ICONOS_REDES: Record<RedSocial, { icono: LucideIcon; etiqueta: string; cssVar: string }> = {
    facebook: { icono: Facebook, etiqueta: 'Facebook', cssVar: '--icono-facebook' },
    instagram: { icono: Instagram, etiqueta: 'Instagram', cssVar: '--icono-instagram' },
    twitter: { icono: Twitter, etiqueta: 'X (Twitter)', cssVar: '--icono-twitter' },
    youtube: { icono: Youtube, etiqueta: 'YouTube', cssVar: '--icono-youtube' },
    linkedin: { icono: Linkedin, etiqueta: 'LinkedIn', cssVar: '--icono-linkedin' },
    whatsapp: { icono: MessageCircle, etiqueta: 'WhatsApp', cssVar: '--icono-whatsapp' },
};


export interface PerfilData {
    razon_social: string;
    textoDerechosAutor?: string;
    descripcion: string;
    titulo: string;
    regisUsuario?: {
        correo?: string;
    };
    movil_corporativo?: number;
    direccion_empresa_relacion?: {
        telefono_empresa?: string;
        correo_empresa?: string;
        horario_atencion?: string;
        prefijo?: {
            prefijoTelefonicoPais?: string;
        };
    };
}
