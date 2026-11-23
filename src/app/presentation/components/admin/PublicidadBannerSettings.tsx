import BannerResponsiveSettings from './BannerResponsiveSettings';
import type { PublicidadForm } from './publicidadFormTypes';
import PatrocinadorPublicidadSelect from './PatrocinadorPublicidadSelect';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
type Props = {
 form: Pick<PublicidadForm, 'tittle' | 'subtittle' | 'body' | 'buttonText' | 'imgs' | 'buttonLink' | 'imagenModo' | 'ajusteImagen' | 'bannerResponsive' | 'buttonAction' | 'patrocinadorReferidos' | 'patrocinadorCorporativoId'>;
 imagenActual?: string;
 onChange: (cambios: Partial<PublicidadForm>) => void;
 securityRoutes: { iud: string; name: string; path: string }[];
 filteredSecurityRoutes: { iud: string; name: string; path: string }[];
 buttonRouteSearch: string;
 setButtonRouteSearch: (value: string) => void;
 selectButtonLinkRoute: (value: string) => void;
};
const NONE_VALUE = '__none__';
export default function PublicidadBannerSettings({ form, imagenActual, onChange, securityRoutes, filteredSecurityRoutes, buttonRouteSearch, setButtonRouteSearch, selectButtonLinkRoute }: Props) {
 return <>
 <BannerResponsiveSettings form={form} archivo={form.imgs[0]} imagenActual={imagenActual} onChange={onChange} />
 <div className="space-y-2"><Label>Acción del botón</Label>
 <Select value={form.buttonAction || 'AUTO'} onValueChange={v => onChange({ buttonAction: v as PublicidadForm['buttonAction'] })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="AUTO">Automática (compatibilidad)</SelectItem><SelectItem value="REFERIDOS">Inscripción con JWT de referidos</SelectItem><SelectItem value="NAVEGACION">Solo navegar a la ruta seleccionada</SelectItem></SelectContent></Select>
 <p className="text-xs text-muted-foreground">Referidos conserva el token y usa el destino autorizado del enlace de inscripción.</p></div>
 <PatrocinadorPublicidadSelect value={form.patrocinadorReferidos || ''} onChange={(key, value) => onChange({ [key]: value })} />
               <div className="space-y-2">
                <Label>Link boton</Label>
                <Select
                  value={securityRoutes.find((route) => route.path === form.buttonLink)?.iud || NONE_VALUE}
                  onValueChange={selectButtonLinkRoute}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecciona ruta de seguridad" />
                  </SelectTrigger>
                  <SelectContent className="max-h-72">
                    <div className="p-2">
                      <Input
                        value={buttonRouteSearch}
                        onChange={(event) => setButtonRouteSearch(event.target.value)}
                        onKeyDown={(event) => event.stopPropagation()}
                        placeholder="Buscar ruta por nombre..."
                        className="h-8"
                      />
                    </div>
                    <SelectItem value={NONE_VALUE}>Sin asignar</SelectItem>
                    {filteredSecurityRoutes.map((route) => (
                      <SelectItem key={route.iud} value={route.iud}>
                        {route.name} - {route.path}
                      </SelectItem>
                    ))}
                    {securityRoutes.length > 0 && !filteredSecurityRoutes.length ? (
                      <SelectItem value="__no_security_route_match__" disabled>
                        No hay rutas con ese nombre
                      </SelectItem>
                    ) : null}
                  </SelectContent>
                </Select>
                {!securityRoutes.length ? (
                  <p className="text-sm text-muted-foreground">No hay rutas de seguridad disponibles.</p>
                ) : null}
              </div>


 </>;
}
