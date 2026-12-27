// Rate limiting en memoria para las server actions de booking/contacto.
// El contenedor corre como instancia única detrás del proxy del servidor (Caddy,
// ver deploy/Caddyfile.djswarthy), por lo que un Map en memoria del proceso es
// suficiente — no hace falta Redis/KV. El proxy es la única vía de entrada: el
// contenedor sólo publica su puerto en el loopback (docker-compose.yml).

import { headers } from "next/headers";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

// Cota de seguridad para que un flood con IPs distintas no haga crecer el Map
// sin límite entre reinicios del contenedor.
const MAX_BUCKETS = 5000;

export function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now()
): boolean {
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });

    if (buckets.size > MAX_BUCKETS) {
      for (const [k, v] of buckets) {
        if (v.resetAt <= now) buckets.delete(k);
      }
    }

    return true;
  }

  if (bucket.count >= limit) {
    return false;
  }

  bucket.count += 1;
  return true;
}

/** Sólo para tests: vacía los cubos entre casos. */
export function resetRateLimit(): void {
  buckets.clear();
}

/**
 * IP del visitante según las cabeceras que escribe el proxy.
 *
 * Manda el **último** valor de X-Forwarded-For: es el que añade el proxy que
 * habla con el contenedor (Caddy sustituye la cabecera por la IP de quien se
 * conecta; nginx, con `$proxy_add_x_forwarded_for`, la añade al final). Los
 * valores anteriores los puede haber escrito el cliente y no se miran.
 *
 * X-Real-IP sólo se usa si no hay X-Forwarded-For. No puede ir primero: Caddy
 * reenvía tal cual la que mande el cliente, así que con ella por delante
 * bastaba inventarse una IP en cada envío para saltarse el límite.
 */
export function clientIpFrom(h: Pick<Headers, "get">): string {
  const forwarded = h.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  if (forwarded) return forwarded;
  return h.get("x-real-ip")?.trim() || "unknown";
}

export async function getClientIp(): Promise<string> {
  return clientIpFrom(await headers());
}
