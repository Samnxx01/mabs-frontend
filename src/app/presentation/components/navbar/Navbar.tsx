import Precarga, { Silueta } from '@/app/presentation/components/common/Precarga';
import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React, { lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetClose } from '@/components/ui/sheet';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Menu, ShoppingCart, X, LogOut, LogIn, ChevronRight } from 'lucide-react';
import ThemeToggle from '@/app/presentation/components/common/ThemeToggle';
import PublicToastNotifications from './PublicToastNotifications';
import LimpiarCacheButton from '@/app/presentation/components/common/LimpiarCacheButton';
import { getNavbarLogoStyle } from '@/app/utils/logoDimensiones';
import { getGovernedLoginPath, getGovernedPublicHomePath } from '@/app/services/governedNavigation';
import { appendPublicAttributionToInternalPath } from '@/app/services/publicAttributionParams';
import { type NavbarProps } from '@/types/components';
import { useNavbar } from './hooks/useNavbar';

const MiniCartContent = lazy(() => import("@/app/presentation/components/carrito/MiniCartContent"));

export default function Navbar({ transparent = false }: NavbarProps = {}): React.ReactElement {
  const {
    navigate,
    useSidePanel,
    totalItems,
    menuItemsWithoutCart,
    handleLogout,
    isLinkActive,
    getUserInitials,
    getUserName,
    getUserEmail,
    getUserRoleLabel,
    getUserProfileLabel,
    handleLogoError,
    miniCartBodyProps,
    resolveIconComponent,
    cartPanelOpen,
    setCartPanelOpen,
    isScrolled,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
    logoUrl,
    logoError,
    logoLoading,
    logoDims,
    menuUsuarioItems,
    user,
    cartItems,
  } = useNavbar();

  const cartTriggerButton = (
    <Button
      variant="ghost"
      size="icon"
      aria-label={`Carrito de compras: ${totalItems} producto${totalItems === 1 ? '' : 's'}`}
      className="relative h-9 w-9 rounded-full border border-button/60 bg-popover/80 p-0 shadow-sm transition-colors hover:border-button hover:bg-button/20"
    >
      <Badge
        className="absolute -right-1.5 -top-1.5 z-10 flex h-4 min-w-4 items-center justify-center rounded-full border border-background bg-button px-1 text-[10px] font-bold leading-none text-button-foreground hover:bg-button"
      >
        {totalItems}
      </Badge>
      <ShoppingCart className="h-5 w-5 text-foreground" />
    </Button>
  );


  const renderCartDropdown = useSidePanel ? (
    <Sheet open={cartPanelOpen} onOpenChange={setCartPanelOpen}>
      <SheetTrigger asChild>
        {cartTriggerButton}
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col sm:max-w-md">
        <SheetHeader className="shrink-0 border-b pb-4">
          <SheetTitle>Tu carrito ({totalItems})</SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto py-4">
          {cartItems.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Tu carrito está vacío</p>
          ) : (
            <Suspense fallback={<Precarga variante="seccion" mensaje="Cargando carrito" />}>
              <MiniCartContent {...miniCartBodyProps} dense />
            </Suspense>
          )}
        </div>
      </SheetContent>
    </Sheet>
  ) : (
    <DropdownMenu open={cartPanelOpen} onOpenChange={setCartPanelOpen} modal={false}>
      <DropdownMenuTrigger asChild>
        {cartTriggerButton}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-[min(22rem,calc(100vw-1.5rem))] p-4 backdrop-blur-lg border-none shadow-xl"
        align="end"
        onInteractOutside={(event) => event.preventDefault()}
      >
        {cartItems.length === 0 ? (
          <DropdownMenuItem disabled className="text-center justify-center font-medium py-4">
            Tu carrito está vacío
          </DropdownMenuItem>
        ) : (
          <Suspense fallback={<Precarga variante="seccion" mensaje="Cargando carrito" />}>
            <MiniCartContent {...miniCartBodyProps} />
          </Suspense>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );


  const resolveIcon = (icon: string | null): React.ReactNode => {
    const Icon = resolveIconComponent(icon);
    return <Icon className="mr-2 h-4 w-4" />;
  };


  const renderProfileDropdown = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-9 w-9 rounded-full border border-button/60 bg-popover/80 p-0 shadow-sm transition-colors hover:border-button hover:bg-button/20"
        >
          <Avatar className="h-full w-full">
            <AvatarFallback className="bg-button text-button-foreground text-sm font-semibold">
              {getUserInitials()}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="w-[min(calc(100vw-1.5rem),22rem)] overflow-hidden rounded-lg border border-primary/20 bg-popover p-0 text-popover-foreground shadow-xl"
        align="end"
        sideOffset={10}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <div className="border-b border-primary/15 bg-[linear-gradient(135deg,hsl(var(--primary)/0.14),hsl(var(--accent)/0.38),hsl(var(--secondary)/0.28))] px-3.5 py-3">
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10 shrink-0 ring-1 ring-primary/25">
              <AvatarFallback className="bg-button text-button-foreground text-sm">
                {getUserInitials()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold leading-5 text-foreground">{getUserName()}</p>
              <p className="truncate text-xs leading-4 text-muted-foreground">{getUserEmail()}</p>
              {(getUserRoleLabel() || getUserProfileLabel()) && (
                <div className="mt-2 flex min-w-0 flex-wrap gap-1.5">
                  {getUserRoleLabel() && (
                    <Badge className="h-5 max-w-full truncate rounded-md border border-primary/15 bg-primary/10 px-2 text-[10px] font-medium text-primary hover:bg-primary/10">
                      {getUserRoleLabel()}
                    </Badge>
                  )}
                  {getUserProfileLabel() && (
                    <Badge className="h-5 max-w-full truncate rounded-md border border-secondary/40 bg-secondary/35 px-2 text-[10px] font-medium text-secondary-foreground hover:bg-secondary/35">
                      {getUserProfileLabel()}
                    </Badge>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        <DropdownMenuSeparator />
        {menuUsuarioItems.map((item) => {
          const finalPath = appendPublicAttributionToInternalPath(item.path);
          return (
          <DropdownMenuItem key={item.key ?? item.path} asChild className="cursor-pointer rounded-md p-0 focus:bg-transparent">
            <Link
              to={finalPath}
              className="flex h-10 min-w-0 items-center rounded-md px-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {resolveIcon(item.icon)} {item.label}
            </Link>
          </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout} className="h-10 cursor-pointer rounded-md bg-secondary/20 px-2.5 text-destructive focus:bg-destructive/10 focus:text-destructive">
          <LogOut className="mr-2 h-4 w-4" /> Cerrar Sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );


  const renderAuthSection = (
    <div className="flex items-center gap-2">
      <LimpiarCacheButton />
      <PublicToastNotifications key={user?.iud || user?._id || 'visitante'} owner={String(user?.iud || user?._id || 'visitante')} />
      <div className="hidden md:block"><ThemeToggle /></div>
      <div className="relative">{renderCartDropdown}</div>
      {user ? renderProfileDropdown : (
        <Button variant="default" onClick={() => navigate(appendPublicAttributionToInternalPath(getGovernedLoginPath()))} className="h-9 px-4 text-sm font-semibold">
          <LogIn className="mr-2 h-4 w-4" /> Ingresar
        </Button>
      )}
    </div>
  );


  const renderMobileMenu = (
    <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="h-9 w-9 md:hidden">
          <Menu className="h-5 w-5" />
          <span className="sr-only">Abrir menú móvil</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full sm:max-w-xs p-0 backdrop-blur-md border-l border-border/50 z-[100]">
        <div className="flex flex-col h-full">
          <SheetHeader className="p-6 border-b border-border/30 backdrop-blur-md bg-background/80">
            <div className="flex items-center justify-between">
              <SheetTitle className="text-xl font-bold text-foreground">Menú</SheetTitle>
              <SheetClose asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-accent/50">
                  <X className="h-4 w-4" />
                </Button>
              </SheetClose>
            </div>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto p-6 space-y-3">
            {menuItemsWithoutCart.map((item) => {
              const isActive = isLinkActive(item.path);
              return (
                <SheetClose asChild key={item.label}>
                  <Link to={appendPublicAttributionToInternalPath(item.path)} className={`flex items-center justify-between px-4 py-3 text-base font-medium rounded-xl transition-all duration-200 border ${isActive ? 'text-primary border-primary shadow-sm' : 'text-foreground border-transparent hover:bg-accent/50 hover:border-accent'}`}>
                    <span className="font-semibold">{item.label}</span>
                    <ChevronRight className={`h-4 w-4 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                  </Link>
                </SheetClose>
              );
            })}
            {menuUsuarioItems.map((item) => (
              <SheetClose asChild key={item.key ?? item.path}>
                <Link to={appendPublicAttributionToInternalPath(item.path)} className="flex items-center justify-between px-4 py-3 text-base font-medium rounded-xl transition-all duration-200 border border-transparent hover:bg-accent/50 hover:border-accent text-foreground">
                  <span className="font-semibold flex items-center">{resolveIcon(item.icon)} {item.label}</span>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </Link>
              </SheetClose>
            ))}
          </div>
          <div className="flex flex-col gap-3 p-6 border-t border-border/30 bg-background/50 backdrop-blur-md">
            <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-accent/30">
              <span className="text-sm font-semibold">Tema</span>
              <ThemeToggle />
            </div>
            <SheetClose asChild>
              <Button variant="outline" onClick={() => navigate(appendPublicAttributionToInternalPath('/carrito'))} className="w-full justify-between font-semibold py-3 rounded-xl border-border/50 hover:border-primary/50">
                <span className="flex items-center"><ShoppingCart className="mr-3 h-4 w-4" /> Ver Carrito</span>
                <Badge variant="destructive" className="ml-2">{totalItems}</Badge>
              </Button>
            </SheetClose>
            {user ? (
              <>
                <SheetClose asChild>
                  <Button variant="destructive" onClick={handleLogout} className="w-full justify-start font-semibold py-3 rounded-xl">
                    <LogOut className="mr-3 h-4 w-4" /> Cerrar Sesión
                  </Button>
                </SheetClose>
              </>
            ) : (
              <SheetClose asChild>
                <Button variant="default" onClick={() => navigate(appendPublicAttributionToInternalPath(getGovernedLoginPath()))} className="w-full justify-start font-semibold py-3 rounded-xl">
                  <LogIn className="mr-3 h-4 w-4" /> Ingresar
                </Button>
              </SheetClose>
            )}
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );


  return (
    <>
      <div className="h-[var(--bar-h-m)] md:h-[var(--bar-h-d)]" style={getNavbarLogoStyle(logoDims.publico)} />
      <nav style={getNavbarLogoStyle(logoDims.publico)} className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-in-out ${transparent && !isScrolled ? "bg-transparent" : isScrolled ? "shadow-lg backdrop-blur-md bg-background/95" : "bg-background/80 backdrop-blur-md"}`}>
        <div className="container max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[var(--bar-h-m)] md:h-[var(--bar-h-d)] flex items-center justify-between">
          <div className="flex items-center h-full">
            <div className="dark:bg-card dark:rounded-lg dark:p-1.5 dark:shadow-sm">
              {/* LOGO RENDERIZADO AQUÍ */}
              {logoLoading ? (
                <div role="status" aria-label="Cargando logo"><Silueta className="h-10 w-24" /></div>
              ) : logoUrl && !logoError ? (
                <ImagenDinamica
                  src={logoUrl}
                  alt="Logo"
                  className="h-[var(--logo-h-m)] md:h-[var(--logo-h-d)] w-auto max-w-[45vw] md:max-w-[280px] object-contain cursor-pointer flex-shrink-0 hover:opacity-80 transition-opacity"
                  onClick={() => navigate(appendPublicAttributionToInternalPath(getGovernedPublicHomePath()))}
                  onError={handleLogoError}
                />
              ) : (
                <span
                  className="text-xs text-muted-foreground italic px-1 cursor-pointer"
                  onClick={() => navigate(appendPublicAttributionToInternalPath(getGovernedPublicHomePath()))}
                >
                  Sin logo
                </span>
              )}
            </div>

            <div className="hidden md:flex items-center gap-1 h-full ml-6">
              {menuItemsWithoutCart.map((item) => {
                const isActive = isLinkActive(item.path);
                return (
                  <Link key={item.label} to={appendPublicAttributionToInternalPath(item.path)} className={`text-sm font-medium transition-all duration-200 h-full flex items-center px-4 relative ${isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'}`}>
                    {item.label}
                    {isActive && <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1/4 h-0.5 bg-primary rounded-full"></div>}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {renderAuthSection}
            <div className="md:hidden">{renderMobileMenu}</div>
          </div>
        </div>
      </nav>
    </>
  );

}

// PR hecho por Gustavo Pereira el 13-02-2026
