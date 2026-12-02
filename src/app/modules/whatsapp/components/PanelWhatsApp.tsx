import React from 'react';
import { PanelConfiguracionWhatsApp } from './PanelConfiguracionWhatsApp';
import { PanelMensajesWhatsApp } from './PanelMensajesWhatsApp';

/** Pestaña WhatsApp: configuración e integración con Meta. */
export function PanelWhatsApp(): React.ReactElement {
  return (
    <div className="space-y-6">
      <PanelConfiguracionWhatsApp />
      <PanelMensajesWhatsApp />
    </div>
  );
}
