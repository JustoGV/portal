import { afterEach, describe, expect, it } from "vitest"
import { limpiarIntentos, pedirIntento } from "@/dal/intentos"
import { FACTOR_INTENTOS } from "@/lib/cuenta"

// Corre contra la base local (D-048). Las cuentas son uuid al azar que no existen, y se borran al terminar.
describe.skipIf(!process.env.DATABASE_URL)("intentos de contraseña por cuenta", () => {
  const cuentas: string[] = []
  const cuenta = () => {
    const id = crypto.randomUUID()
    cuentas.push(id)
    return id
  }
  afterEach(async () => {
    for (const id of cuentas.splice(0)) await limpiarIntentos(id)
  })

  it("deja 5, frena el sexto y no toca a otra cuenta", async () => {
    const a = cuenta()
    for (let i = 0; i < FACTOR_INTENTOS; i++) expect(await pedirIntento(a)).toBe(true)
    expect(await pedirIntento(a)).toBe(false)
    expect(await pedirIntento(cuenta())).toBe(true)
  })

  it("12 pedidos al mismo tiempo: pasan 5", async () => {
    const a = cuenta()
    const r = await Promise.all(Array.from({ length: 12 }, () => pedirIntento(a)))
    expect(r.filter(Boolean)).toHaveLength(FACTOR_INTENTOS)
  })

  it("con la contraseña bien, vuelve a cero", async () => {
    const a = cuenta()
    for (let i = 0; i < FACTOR_INTENTOS; i++) await pedirIntento(a)
    await limpiarIntentos(a)
    expect(await pedirIntento(a)).toBe(true)
  })
})
