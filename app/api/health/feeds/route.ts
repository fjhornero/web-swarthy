import { getLatestSoundCloudTracks, getLatestYouTubeVideos } from "@/lib/feeds";
import { feedHealth, type FeedHealth } from "@/lib/feed-health";

// Salud de los feeds de música, para un monitor externo (Uptime Kuma): 200 si
// la portada tiene sesiones que enseñar y 503, con el motivo en `problems`, si
// YouTube o SoundCloud han dejado de responder o han cambiado de formato.
// /api/health sigue siendo el chequeo trivial del contenedor: no debe depender
// de terceros, o un fallo de YouTube revertiría un despliegue sano.
//
// No lleva `dynamic = "force-dynamic"` a propósito: eso desactivaría la caché
// de los fetch de lib/feeds.ts (revalidate: 3600) y cada sondeo iría contra
// YouTube. Así lee lo mismo que la portada en su próxima regeneración.

// Volver a parsear la página del canal (~1 MB) en cada petición sería un
// regalo para quien quiera cargar el servidor: el resultado se guarda cinco
// minutos en memoria.
const TTL_MS = 5 * 60 * 1000;
let cached: { at: number; report: FeedHealth } | null = null;

export async function GET() {
  const now = Date.now();
  if (!cached || now - cached.at >= TTL_MS) {
    const [videos, tracks] = await Promise.allSettled([
      getLatestYouTubeVideos(),
      getLatestSoundCloudTracks(),
    ]);
    cached = {
      at: now,
      report: feedHealth(
        videos.status === "fulfilled" ? videos.value : [],
        tracks.status === "fulfilled" ? tracks.value : []
      ),
    };
  }

  return Response.json(
    { ...cached.report, checkedAt: new Date(cached.at).toISOString() },
    {
      status: cached.report.ok ? 200 : 503,
      headers: { "Cache-Control": "no-store" },
    }
  );
}
