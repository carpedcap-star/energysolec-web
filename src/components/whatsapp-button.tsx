'use client';
import { useSiteContact } from './site-contact';
import { waLink } from '@/lib/site';
import { IconWhatsapp } from './icons';

/** Botón de WhatsApp con mensaje prellenado; el número sale de /admin/configuración (nunca fijo en el código). */
export function WhatsAppButton({ text, label = 'Escríbenos por WhatsApp', className = 'btn-ghost' }: { text: string; label?: string; className?: string }) {
  const c = useSiteContact();
  if (!c.whatsapp) return null;
  return (
    <a href={waLink(text, c.whatsapp)} target="_blank" rel="noopener" data-track="whatsapp_click" className={className}>
      <IconWhatsapp className="h-4 w-4" /> {label}
    </a>
  );
}
