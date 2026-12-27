import {
  AudioLines,
  Disc3,
  Facebook,
  Music,
  Music2,
  Twitch,
  Twitter,
  Youtube,
  type LucideIcon,
} from "lucide-react";

// Icono de cada perfil de `site.socials`, por su etiqueta. Lo comparten la
// rejilla de redes de la portada y la página /links. lucide no trae los
// logotipos de Spotify, SoundCloud ni TikTok: llevan el icono musical que más
// se les parece.
const icons: Record<string, LucideIcon> = {
  Spotify: AudioLines,
  SoundCloud: Disc3,
  YouTube: Youtube,
  Facebook: Facebook,
  X: Twitter,
  TikTok: Music2,
  Twitch: Twitch,
};

/** Un perfil nuevo sin icono propio cae a la nota musical. */
export function socialIcon(label: string): LucideIcon {
  return icons[label] ?? Music;
}
