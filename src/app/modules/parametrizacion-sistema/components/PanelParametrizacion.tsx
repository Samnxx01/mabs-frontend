import React from 'react';
import { PanelClaves } from '@/app/modules/claves-sistema/components/PanelClaves';
import { InterruptorCaptcha } from '@/app/modules/captcha/components/InterruptorCaptcha';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { PanelDominios } from './PanelDominios';

export type PestanaParametrizacion = 'dominios' | 'claves';

/** Parametrización central: dominios/URLs (apisdominios) y claves (clavessistema). Sirve en página o en diálogo. */
export function PanelParametrizacion({ inicial = 'dominios' }: { inicial?: PestanaParametrizacion }): React.ReactElement {
  return (
    <Tabs defaultValue={inicial} className="w-full space-y-4">
      <InterruptorCaptcha />
      <TabsList>
        <TabsTrigger value="dominios">Dominios y URLs</TabsTrigger>
        <TabsTrigger value="claves">Claves</TabsTrigger>
      </TabsList>
      <TabsContent value="dominios"><PanelDominios /></TabsContent>
      <TabsContent value="claves"><PanelClaves /></TabsContent>
    </Tabs>
  );
}
