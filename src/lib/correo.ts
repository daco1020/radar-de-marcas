import { marked } from "marked";
import { RESPONSABLE } from "@/lib/privacidad";

// Arma el HTML de una campaña a partir de su texto en Markdown.

export type Borrador = { asunto: string; preheader: string; cuerpo: string };

const SITIO = /^https?:\/\/(?:www\.)?reamarketing\.co(?=[/?#]|$)/i;

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Nombre corto de la campaña para reconocer sus visitas en el panel de tráfico. */
export function etiqueta(asunto: string): string {
  return (
    asunto
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "campana"
  );
}

/** Agrega las etiquetas de campaña a los enlaces de nuestro sitio; los demás quedan igual. */
export function conUtm(href: string, campana: string): string {
  if (!SITIO.test(href)) return href;
  const u = new URL(href);
  u.searchParams.set("utm_source", "brevo");
  u.searchParams.set("utm_medium", "email");
  u.searchParams.set("utm_campaign", campana);
  return u.toString();
}

/** Lo que falta para poder enviar, o null si está lista. */
export function faltaEnCampana(b: Borrador): string | null {
  if (!b.asunto.trim()) return "Escribe el asunto.";
  if (b.cuerpo.trim().length < 20) return "Escribe el contenido del correo.";
  return null;
}

export function htmlCorreo(b: Borrador): string {
  const campana = etiqueta(b.asunto);
  const cuerpo = marked
    .parse(b.cuerpo, { async: false })
    .replace(
      /<a href="([^"]*)"/g,
      (_, h: string) => `<a href="${esc(conUtm(h.replace(/&amp;/g, "&"), campana))}"`,
    );
  // {{ unsubscribe }} lo reemplaza Brevo por el enlace de baja de cada persona.
  return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(b.asunto)}</title>
<style>
body{margin:0;background:#f3f4f5;color:#1b1d20;font-family:Helvetica,Arial,sans-serif}
.c{font-size:16px;line-height:1.6}
.c h1,.c h2,.c h3{line-height:1.25;color:#08090a;margin:28px 0 10px}.c h1{font-size:26px;margin-top:0}.c h2{font-size:20px}.c h3{font-size:17px}
.c p{margin:0 0 16px}.c ul,.c ol{margin:0 0 16px;padding-left:22px}.c li{margin-bottom:6px}
.c a{color:#0a7a53}.c img{max-width:100%;height:auto}
.c blockquote{margin:0 0 16px;padding-left:14px;border-left:3px solid #35d49a}
.p,.p a{font-size:12.5px;line-height:1.6;color:#62676f}
</style></head>
<body>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f5"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">
<tr><td style="padding:0 8px 18px;font-size:17px;font-weight:bold;color:#08090a">REA <span style="color:#0a7a53">Marketing</span></td></tr>
<tr><td class="c" style="background:#ffffff;border-radius:12px;padding:32px 28px">
${cuerpo}
</td></tr>
<tr><td class="p" style="padding:20px 8px">
Recibes este correo porque te suscribiste en reamarketing.co. <a href="{{ unsubscribe }}">Darme de baja</a><br>
REA Marketing · ${esc(RESPONSABLE.direccion)}, ${esc(RESPONSABLE.ciudad)}, Colombia · ${esc(RESPONSABLE.correo)}
</td></tr></table></td></tr></table>
</body></html>`;
}
