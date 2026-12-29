import { marked } from "marked";
import texto from "../content/legal/privacy.md?raw";

/**
 * Who is responsible for personal data. These details are public on /privacy.
 * Until every field is filled in, the page, its links and the sign-up checkbox only show in
 * development, so an unfinished policy can't go live by accident.
 */
export const RESPONSABLE = {
  nombre: "Daniel Correa",
  ciudad: "Medellín",
  direccion: "Carrera 49A # 76-15",
  correo: "mercadeo@ecomaudit.net",
  /** YYYY-MM-DD the current version took effect. Change it whenever the text changes. */
  vigente: "2026-12-29",
};

type Responsable = typeof RESPONSABLE;

const FALTA: Record<keyof Responsable, string> = {
  nombre: "[NOMBRE LEGAL]",
  ciudad: "[CIUDAD]",
  direccion: "[DIRECCIÓN]",
  correo: "[CORREO DE CONTACTO]",
  vigente: "[FECHA]",
};

export function privacidadLista(r: Responsable = RESPONSABLE): boolean {
  return Object.values(r).every((v) => v.trim() !== "");
}

export const PRIVACIDAD_VISIBLE = privacidadLista() || import.meta.env.DEV;

export function privacidadHtml(r: Responsable = RESPONSABLE): string {
  const md = texto.replace(/\{\{(\w+)\}\}/g, (_, k: keyof Responsable) => r[k] || FALTA[k]);
  return marked.parse(md, { async: false });
}
