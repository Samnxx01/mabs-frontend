import React from 'react';
import { Crown, Home, Landmark, LayoutDashboard, Settings, User as UserIcon } from 'lucide-react';

/** Tipos, constantes y utilidades de AdminNavbar, separados del componente y de su hook. */
export const MENU_ICON_MAP: Record<string, React.ElementType> = {
    USER: UserIcon,
    HOME: Home,
    CROWN: Crown,
    LAYOUT_DASHBOARD: LayoutDashboard,
    SETTINGS: Settings,
    LANDMARK: Landmark,
    CIRCLE: UserIcon,
}
