import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getGovernedLoginPath } from '@/app/services/governedNavigation';
import { Loader2, AlertTriangle, UserPlus, Eye, EyeOff } from 'lucide-react';
import { useRegistro } from './hooks/useRegistro';
import { CRITICAL_ERROR_TITLE } from './hooks/registroTipos';
import TerminosRegistro from './TerminosRegistro';

// --- Interfaces ---

export default function Registro(): React.ReactElement {
  const {
    captcha,
    terminos,
    fondoListo,
    form,
    comprobarCorreo,
    invalidarCorreo,
    handleCloseDialog,
    onFormInvalid,
    onValidSubmit,
    showPassword,
    setShowPassword,
    showConfirmPassword,
    setShowConfirmPassword,
    checkingEmail,
    isSubmitting,
    logoUrl,
    setLogoUrl,
    backgroundUrl,
    dialogOpen,
    setDialogOpen,
    dialogMessage,
  } = useRegistro();

  return (
    <div
      className="relative flex justify-center items-center min-h-screen bg-background bg-center bg-cover p-4 sm:p-6"
      style={{
        backgroundImage: fondoListo
          ? `linear-gradient(hsl(var(--foreground) / .18), hsl(var(--foreground) / .18)), url("${fondoListo}")`
          : undefined
      }}
    >
      {backgroundUrl ? <div className="absolute inset-0 bg-background/20 backdrop-blur-[1px]" /> : null}

      {/* --- DIALOG DE ERROR CRÍTICO --- */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="w-[300px] rounded-lg text-center p-6 bg-card border-border">
          <DialogHeader className="flex items-center space-y-3">
            <AlertTriangle className="h-10 w-10 text-destructive mx-auto" />

            <DialogTitle id="error-dialog-title" className="text-xl font-bold pt-2 text-foreground">
              {CRITICAL_ERROR_TITLE}
            </DialogTitle>
          </DialogHeader>

          <p className="text-muted-foreground mt-2">
            {dialogMessage}
          </p>

          <DialogFooter className="mt-4 flex justify-center">
            <Button
              type="button"
              onClick={handleCloseDialog}
              variant="outline"
            >
              Entendido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Contenedor del Formulario — mismo contraste que Login */}
      <Card className="relative z-10 w-full max-w-md shadow-2xl border-border bg-card/95 backdrop-blur">
        <CardContent className="p-6 sm:p-8 flex flex-col items-center">

          {/* Logo con adaptación dark/light */}
          {logoUrl ? (
            <div className="mb-4 p-4 rounded-full bg-primary/10 dark:bg-primary/20">
              <ImagenDinamica
                src={logoUrl}
                alt="Logo"
                className="h-16 w-auto object-contain"
                onError={() => setLogoUrl(null)}
              />
            </div>
          ) : null}

          {/* Icono decorativo */}
          <div className="mb-4 p-3 rounded-full bg-secondary/25">
            <UserPlus className="w-6 h-6 text-secondary-foreground" />
          </div>

          <h1 className="text-2xl font-semibold mb-1 text-center text-foreground">
            Regístrate
          </h1>
          <p className="text-sm text-muted-foreground mb-6 text-center">
            Únete a la comunidad Mabs by Gabs
          </p>

          {/* Formulario */}
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onValidSubmit, onFormInvalid)}
              className="space-y-4 w-full"
            >

              {/* Campo Correo */}
              <FormField
                control={form.control}
                name="email"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">Correo electrónico</FormLabel>
                    <FormControl>
                      <Input 
                        type="email" 
                        placeholder="ejemplo@correo.com" 
                        className="bg-background border-input focus:border-primary focus:ring-primary"
                        {...field}
                        onBlur={() => { field.onBlur(); void comprobarCorreo(); }}
                        onChange={(e) => { field.onChange(e); invalidarCorreo(); }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Campo Contraseña */}
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">Contraseña</FormLabel>
                    <div className="relative">
                      <FormControl>
                        <Input 
                        type={showPassword ? "text" : "password"} 
                        placeholder="Mínimo 8 caracteres" 
                        autoComplete="new-password" className="pr-12 bg-background border-input focus:border-primary focus:ring-primary"
                        {...field} 
                      />
                      </FormControl>
                      <button type="button" className="absolute inset-y-0 right-0 px-3 text-muted-foreground" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'} aria-pressed={showPassword} onClick={() => setShowPassword(v => !v)}>{showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Campo Confirmar Contraseña */}
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">Confirmar Contraseña</FormLabel>
                    <div className="relative">
                      <FormControl>
                        <Input 
                        type={showConfirmPassword ? "text" : "password"} 
                        placeholder="Repite la contraseña" 
                        autoComplete="new-password" className="pr-12 bg-background border-input focus:border-primary focus:ring-primary"
                        {...field} 
                      />
                      </FormControl>
                      <button type="button" className="absolute inset-y-0 right-0 px-3 text-muted-foreground" aria-label={showConfirmPassword ? 'Ocultar confirmación de contraseña' : 'Mostrar confirmación de contraseña'} aria-pressed={showConfirmPassword} onClick={() => setShowConfirmPassword(v => !v)}>{showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}</button>
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Botón de Enviar */}
              {captcha.widget}
              <TerminosRegistro terminos={terminos} />
              <Button
                type="submit"
                className="w-full h-12 text-base font-semibold mt-6 transition-colors"
                disabled={isSubmitting || checkingEmail || !captcha.ready || !terminos.documento || !terminos.aceptado || terminos.cargando || Boolean(terminos.error)}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Registrando...
                  </>
                ) : (
                  'Crear Mi Cuenta'
                )}
              </Button>

              {/* Enlace de Navegación */}
              <p className="text-sm text-center text-muted-foreground pt-2">
                ¿Ya tienes una cuenta?{' '}
                <Link 
                  to={getGovernedLoginPath()} 
                  className="text-primary font-semibold hover:underline transition-colors"
                >
                  Inicia sesión aquí
                </Link>
              </p>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );

}
