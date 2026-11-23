import ImagenDinamica from '@/app/presentation/components/common/ImagenDinamica';
import { GoogleSignInButton } from './GoogleSignInButton';
import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Loader2, AlertTriangle, Eye, EyeOff } from 'lucide-react';
import { getGovernedRegisterPath, getGovernedForgotPasswordPath } from '@/app/services/governedNavigation';
import { useLogin } from './hooks/useLogin';
import { CRITICAL_ERROR_TITLE } from './hooks/loginTipos';

// --- Interfaces ---

export default function Login(): React.ReactElement {
  const {
    captcha,
    fondoListo,
    form,
    handleCloseDialog,
    onFormInvalid,
    onValidSubmit,
    isSubmitting,
    dialogOpen,
    setDialogOpen,
    dialogMessage,
    logoUrl,
    setLogoUrl,
    backgroundUrl,
    rememberCredentials,
    setRememberCredentials,
    showPassword,
    setShowPassword,
  } = useLogin();

  return (
    <div
      className="relative flex justify-center items-center min-h-screen bg-background bg-center bg-cover p-4 sm:p-6"
      style={{
        backgroundImage: fondoListo
          ? `linear-gradient(hsl(var(--foreground) / .18), hsl(var(--foreground) / .18)), url("${fondoListo}")`
          : undefined
      }}
    >
      {backgroundUrl && <div className="absolute inset-0 bg-background/20 backdrop-blur-[1px]" />}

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
              className="w-full sm:w-auto"
            >
              Entendido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Contenedor del Formulario con adaptación dark/light */}
      <Card className="relative z-10 w-full max-w-md shadow-2xl border-border bg-card/95 backdrop-blur">
        <CardContent className="p-6 sm:p-8 flex flex-col items-center">

          {/* Logo y Títulos */}
          <div className="mb-4 p-4 rounded-full bg-primary/10 dark:bg-primary/20">
            {logoUrl ? (
              <ImagenDinamica
                src={logoUrl}
                alt="Logo"
                className="h-16 w-auto filter dark:brightness-110"
                onError={() => setLogoUrl(null)}
              />
            ) : (
              <span className="inline-flex h-16 items-center text-sm text-muted-foreground italic">
                Sin logo
              </span>
            )}
          </div>
          <h1 className="text-2xl font-semibold mb-1 text-center text-foreground">
            Bienvenido/a de vuelta
          </h1>
          <p className="text-sm text-muted-foreground mb-6 text-center">
            Accede a tu cuenta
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
                name="correo"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground">Correo electrónico</FormLabel>
                    <FormControl>
                      <Input
                        type="email"
                        autoComplete="username"
                        placeholder="tu.correo@ejemplo.com"
                        className="bg-background border-input focus:border-primary focus:ring-primary"
                        {...field}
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
                    <FormControl>
                      <div className="relative">
                        <Input
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Tu contraseña secreta"
                          className="bg-background border-input pr-10 focus:border-primary focus:ring-primary"
                          {...field}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((prev) => !prev)}
                          className="absolute inset-y-0 right-0 flex items-center px-3 text-muted-foreground hover:text-foreground"
                          aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                          tabIndex={-1}
                        >
                          {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Recordar correo y recuperación de contraseña */}
              <div className="flex items-center justify-between gap-3 pt-1 pb-3">
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="remember-credentials"
                    checked={rememberCredentials}
                    onCheckedChange={(checked) => setRememberCredentials(checked === true)}
                  />
                  <Label
                    htmlFor="remember-credentials"
                    className="cursor-pointer text-sm font-normal text-muted-foreground"
                  >
                    Recordar correo
                  </Label>
                </div>
                <Link
                  to={getGovernedForgotPasswordPath()}
                  className="text-sm text-primary hover:underline font-medium transition-colors shrink-0"
                >
                  ¿Olvidaste tu contraseña?
                </Link>
              </div>

              {/* Botón de Acceder */}
              {captcha.widget}
              <Button
                type="submit"
                className="w-full h-12 text-base font-semibold transition-colors"
                disabled={isSubmitting || !captcha.ready}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Ingresando...
                  </>
                ) : (
                  'Acceder a mi Cuenta'
                )}
              </Button>

              <GoogleSignInButton
                disabled={isSubmitting || !captcha.ready}
                onCredential={(id_token) => { void onValidSubmit({ id_token }); }}
              />

              {/* Enlace a Registro */}
              <p className="text-sm text-center text-muted-foreground pt-2">
                ¿Aún no tienes cuenta?{' '}
                <Link
                  to={getGovernedRegisterPath()}
                  state={{ registro: { rolCorporativo: 'INVITADO' } }}
                  className="text-primary font-semibold hover:underline transition-colors"
                >
                  Regístrate aquí
                </Link>
              </p>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );

}
