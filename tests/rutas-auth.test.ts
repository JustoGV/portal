import { describe, expect, it } from "vitest"
import { auth, RUTAS_APAGADAS } from "@/lib/auth"

// Las rutas de better-auth que comprueban la contraseña están apagadas: se hace por las acciones, que cuentan
// los intentos. Una contestaría 401 sin sesión; apagada, 404.
const BASE = process.env.BETTER_AUTH_URL ?? "http://localhost:3000"
const pedir = async (ruta: string) =>
  (await auth.handler(new Request(`${BASE}/api/auth${ruta}`, { method: "POST", headers: { origin: BASE, "content-type": "application/json" }, body: JSON.stringify({ password: "x", currentPassword: "x", newPassword: "otra-larga-1", code: "000000" }) }))).status

describe.skipIf(!process.env.DATABASE_URL)("rutas de better-auth", () => {
  it.each(RUTAS_APAGADAS)("%s está apagada, también con barra al final", async (ruta) => {
    expect(await pedir(ruta)).toBe(404)
    expect(await pedir(`${ruta}/`)).toBe(404)
  })

  it("las que usa el ingreso siguen prendidas", async () => {
    expect(await pedir("/two-factor/verify-totp")).not.toBe(404)
    expect(await pedir("/two-factor/verify-backup-code")).not.toBe(404)
  })
})
