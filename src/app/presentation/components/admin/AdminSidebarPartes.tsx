import React from 'react';
import { LayoutDashboard, Package, Tags, Users, ScrollText, Settings, Network, Palette, SquareStack, Route, Building2, ShoppingCart, MapPin, Globe, Shield, Bell, FileText, BarChart2, Star, Layers, Link, Mail, Image, UserCheck, Database, Key, Sliders, BookOpen, Truck, CreditCard, MessageSquare, Calendar, Search, PieChart, HelpCircle, Boxes, Store, Percent, Award, Zap, Landmark, ClipboardList, Lock, RefreshCw, Code, Eye, Hash, Flag, Folder, UserCog, Handshake } from 'lucide-react';
import { normalizeRoutePath } from '@/app/services/routePathNormalizer';

/** Tipos, utilidades y piezas auxiliares de AdminSidebar, separados del componente. */
export const iconByLabel = (label: string, path: string): React.ReactNode => {
    const l = label.trim().toLowerCase();
    const p = normalizeRoutePath(path).toLowerCase();

    // Por label (más específico primero)
    if (l.includes('dashboard') || l.includes('inicio')) return <LayoutDashboard className="w-4 h-4" />;
    if (l.includes('producto')) return <Package className="w-4 h-4" />;
    if (l.includes('categor')) return <Tags className="w-4 h-4" />;
    if (l.includes('usuario') && !l.includes('menu')) return <Users className="w-4 h-4" />;
    if (l.includes('referido') || l.includes('referral')) return <Handshake className="w-4 h-4" />;
    if (l.includes('pedido') || l.includes('orden')) return <ClipboardList className="w-4 h-4" />;
    if (l.includes('ruta') || l.includes('route')) return <Route className="w-4 h-4" />;
    if (l.includes('membres')) return <Award className="w-4 h-4" />;
    if (l.includes('comis')) return <Percent className="w-4 h-4" />;
    if (l.includes('correo') || l.includes('email') || l.includes('mail')) return <Mail className="w-4 h-4" />;
    if (l.includes('paleta') || l.includes('color')) return <Palette className="w-4 h-4" />;
    if (l.includes('personalizaci') || l.includes('branding')) return <Palette className="w-4 h-4" />;
    if (l.includes('empresa') || l.includes('tenant')) return <Building2 className="w-4 h-4" />;
    if (l.includes('gobernanz') || l.includes('gobernaz')) return <Landmark className="w-4 h-4" />;
    if (l.includes('parametr') || l.includes('config')) return <Sliders className="w-4 h-4" />;
    if (l.includes('rol') || l.includes('permiso')) return <Shield className="w-4 h-4" />;
    if (l.includes('notif')) return <Bell className="w-4 h-4" />;
    if (l.includes('report') || l.includes('informe')) return <BarChart2 className="w-4 h-4" />;
    if (l.includes('analít') || l.includes('estadíst')) return <PieChart className="w-4 h-4" />;
    if (l.includes('inventar')) return <Boxes className="w-4 h-4" />;
    if (l.includes('proveedor') || l.includes('supplier')) return <Truck className="w-4 h-4" />;
    if (l.includes('pago') || l.includes('factura') || l.includes('cobro')) return <CreditCard className="w-4 h-4" />;
    if (l.includes('banco') || l.includes('finanz')) return <Landmark className="w-4 h-4" />;
    if (l.includes('mensaj') || l.includes('chat')) return <MessageSquare className="w-4 h-4" />;
    if (l.includes('calend') || l.includes('agenda')) return <Calendar className="w-4 h-4" />;
    if (l.includes('buscar') || l.includes('search')) return <Search className="w-4 h-4" />;
    if (l.includes('imagen') || l.includes('media') || l.includes('foto')) return <Image className="w-4 h-4" />;
    if (l.includes('document') || l.includes('archivo')) return <FileText className="w-4 h-4" />;
    if (l.includes('log') || l.includes('audit')) return <ScrollText className="w-4 h-4" />;
    if (l.includes('seguridad') || l.includes('acceso')) return <Lock className="w-4 h-4" />;
    if (l.includes('api') || l.includes('webhook')) return <Code className="w-4 h-4" />;
    if (l.includes('integrac')) return <Link className="w-4 h-4" />;
    if (l.includes('tienda') || l.includes('store')) return <Store className="w-4 h-4" />;
    if (l.includes('carrito')) return <ShoppingCart className="w-4 h-4" />;
    if (l.includes('ubicac') || l.includes('direcc') || l.includes('zona')) return <MapPin className="w-4 h-4" />;
    if (l.includes('web') || l.includes('sitio') || l.includes('público')) return <Globe className="w-4 h-4" />;
    if (l.includes('feature') || l.includes('funcional')) return <Zap className="w-4 h-4" />;
    if (l.includes('plan') || l.includes('suscr')) return <Star className="w-4 h-4" />;
    if (l.includes('ayuda') || l.includes('soport')) return <HelpCircle className="w-4 h-4" />;
    if (l.includes('admin')) return <UserCog className="w-4 h-4" />;
    if (l.includes('perfil') || l.includes('profile')) return <UserCheck className="w-4 h-4" />;
    if (l.includes('contenido') || l.includes('content')) return <BookOpen className="w-4 h-4" />;
    if (l.includes('publicaci') || l.includes('post') || l.includes('blog')) return <FileText className="w-4 h-4" />;
    if (l.includes('banner') || l.includes('slider')) return <Image className="w-4 h-4" />;
    if (l.includes('descuento') || l.includes('cupon')) return <Percent className="w-4 h-4" />;
    if (l.includes('sync') || l.includes('sincron')) return <RefreshCw className="w-4 h-4" />;
    if (l.includes('vista') || l.includes('view')) return <Eye className="w-4 h-4" />;
    if (l.includes('campo') || l.includes('field')) return <Hash className="w-4 h-4" />;
    if (l.includes('país') || l.includes('nacion') || l.includes('region')) return <Flag className="w-4 h-4" />;
    if (l.includes('folder') || l.includes('carpeta')) return <Folder className="w-4 h-4" />;
    if (l.includes('base de dato') || l.includes('database')) return <Database className="w-4 h-4" />;
    if (l.includes('token') || l.includes('clave') || l.includes('key')) return <Key className="w-4 h-4" />;
    if (l.includes('red') || l.includes('network')) return <Network className="w-4 h-4" />;
    if (l.includes('nivel') || l.includes('jerarqu')) return <Layers className="w-4 h-4" />;
    if (l.includes('modulo') || l.includes('módulo')) return <SquareStack className="w-4 h-4" />;

    // Fallback por path
    if (p.includes('/dashboard')) return <LayoutDashboard className="w-4 h-4" />;
    if (p.includes('/productos')) return <Package className="w-4 h-4" />;
    if (p.includes('/usuarios')) return <Users className="w-4 h-4" />;
    if (p.includes('/referidos')) return <Handshake className="w-4 h-4" />;
    if (p.includes('/pedidos')) return <ClipboardList className="w-4 h-4" />;
    if (p.includes('/rutas')) return <Route className="w-4 h-4" />;
    if (p.includes('/configuracion')) return <Settings className="w-4 h-4" />;
    if (p.includes('/parametrizacion')) return <Sliders className="w-4 h-4" />;
    if (p.includes('/gobernanz')) return <Landmark className="w-4 h-4" />;

    return <SquareStack className="w-4 h-4" />;
};
