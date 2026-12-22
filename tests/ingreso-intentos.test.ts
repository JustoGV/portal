import { eq, inArray, like } from "drizzle-orm"
import { afterEach, describe, expect, it } from "vitest"
import { limpiarIngreso, pedirIngreso } from "@/dal/intentos"
import { db } from "@/db"
import { authRateLimit, intentosIngreso } from "@/db/schema"
import { auth } from "@/lib/auth"

// Corre contra la base local (D-048), por la misma ruta que usa el navegador. Cada pedido sale de una dirección
// distinta (198.51.100.x, reservada para ejemplos), así el tope por dirección no tapa al de la cuenta.
const BASE = process.env.BETTER_AUTH_URL ?? "http://localhost:3000"
const RED = "198.51.100."

describe.skipIf(!process.env.DATABASE_URL)("tope de intentos del ingreso, por cuenta (D-052)", () => {
  let ip = 0
  const claves: string[] = []
  const mail = () => {
    const m = `prueba-${crypto.randomUUID()}@example.com`
    claves.push(m)
    return m
  }
  const entrar = async (email: string) =>
    (await auth.handler(new Request(`${BASE}/api/auth/sign-in/email`, { method: "POST", headers: { origin: BASE, "content-type": "application/json", "x-forwarded-for": `${RED}${++ip}` }, body: JSON.stringify({ email, password: "equivocada-1" }) }))).status
  const anotados = async (clave: string) => (await db.select({ id: intentosIngreso.id }).from(intentosIngreso).where(eq(intentosIngreso.emailClave, clave))).length

  afterEach(async () => {
    if (claves.length) await db.delete(intentosIngreso).where(inArray(intentosIngreso.emailClave, claves.splice(0)))
    await db.delete(authRateLimit).where(like(authRateLimit.key, `${RED}%`))
    ip = 0
  })

  it("20 pedidos juntos: pasan 5", async () => {
    const m = mail()
    const r = await Promise.all(Array.from({ length: 20 }, () => entrar(m)))
    expect(r.filter((x) => x === 401)).toHaveLength(5)
    expect(r.filter((x) => x === 429)).toHaveLength(15)
  })

  it("seguidos: el sexto se frena, también con mayúsculas, y otra cuenta no se afecta", async () => {
    const m = mail()
    for (let i = 0; i < 5; i++) expect(await entrar(m)).toBe(401)
    expect(await entrar(m.toUpperCase())).toBe(429)
    expect(await entrar(mail())).toBe(401)
  })

  it("lo que no es un mail, o es demasiado largo, da el error genérico y no se guarda", async () => {
    const raros = [`factor:${crypto.randomUUID()}`, `${"a".repeat(5000)}@example.com`]
    claves.push(...raros)
    for (const x of raros) {
      expect(await entrar(x)).toBe(401)
      expect(await anotados(x)).toBe(0)
    }
  })

  it("al entrar bien, su mail vuelve a cero y se borran los intentos de más de un día", async () => {
    const [a, viejo, reciente] = [mail(), mail(), mail()]
    await pedirIngreso(a)
    await pedirIngreso(reciente)
    await db.insert(intentosIngreso).values({ emailClave: viejo, creadoEn: new Date(Date.now() - 25 * 3_600_000) })
    await limpiarIngreso(a)
    expect([await anotados(a), await anotados(viejo), await anotados(reciente)]).toEqual([0, 0, 1])
  })
})
