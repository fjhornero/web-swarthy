import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, clientIpFrom, resetRateLimit } from "@/lib/rate-limit";

const WINDOW = 10 * 60 * 1000;

describe("checkRateLimit", () => {
  beforeEach(() => resetRateLimit());

  it("permite `limit` intentos y bloquea el siguiente dentro de la ventana", () => {
    const t0 = 1_000_000;
    expect(checkRateLimit("booking:1.1.1.1", 3, WINDOW, t0)).toBe(true);
    expect(checkRateLimit("booking:1.1.1.1", 3, WINDOW, t0 + 1)).toBe(true);
    expect(checkRateLimit("booking:1.1.1.1", 3, WINDOW, t0 + 2)).toBe(true);
    expect(checkRateLimit("booking:1.1.1.1", 3, WINDOW, t0 + 3)).toBe(false);
  });

  it("reabre el cubo cuando expira la ventana", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < 3; i++) checkRateLimit("k", 3, WINDOW, t0);
    expect(checkRateLimit("k", 3, WINDOW, t0 + WINDOW - 1)).toBe(false);
    expect(checkRateLimit("k", 3, WINDOW, t0 + WINDOW)).toBe(true);
  });

  it("las claves son independientes", () => {
    const t0 = 1_000_000;
    for (let i = 0; i < 3; i++) checkRateLimit("a", 3, WINDOW, t0);
    expect(checkRateLimit("a", 3, WINDOW, t0)).toBe(false);
    expect(checkRateLimit("b", 3, WINDOW, t0)).toBe(true);
  });
});

describe("clientIpFrom", () => {
  it("usa la IP que escribe Caddy en X-Forwarded-For", () => {
    expect(clientIpFrom(new Headers({ "x-forwarded-for": "203.0.113.7" }))).toBe("203.0.113.7");
  });

  it("se queda con el último valor: los anteriores los puede inventar el cliente", () => {
    const h = new Headers({ "x-forwarded-for": "10.0.0.1, 198.51.100.9 , 203.0.113.7" });
    expect(clientIpFrom(h)).toBe("203.0.113.7");
  });

  it("no deja que un X-Real-IP enviado por el cliente sustituya a la IP del proxy", () => {
    const h = new Headers({ "x-real-ip": "10.9.9.9", "x-forwarded-for": "203.0.113.7" });
    expect(clientIpFrom(h)).toBe("203.0.113.7");
  });

  it("cae a X-Real-IP sólo si el proxy no manda X-Forwarded-For", () => {
    expect(clientIpFrom(new Headers({ "x-real-ip": " 203.0.113.8 " }))).toBe("203.0.113.8");
  });

  it("sin ninguna de las dos, todos comparten la clave «unknown»", () => {
    expect(clientIpFrom(new Headers())).toBe("unknown");
    expect(clientIpFrom(new Headers({ "x-forwarded-for": " " }))).toBe("unknown");
  });
});
