import "server-only"
import { and, count, eq, gte, sql } from "drizzle-orm"
import { db } from "@/db"
import { intentosIngreso } from "@/db/schema"
import { claveIntentosFactor, FACTOR_INTENTOS } from "@/lib/cuenta"

// Las llamadas a auth.api desde el servidor no pasan por el límite de lib/auth.ts (ese corre en la ruta
// /api/auth). Por eso toda acción que comprueba la contraseña de una cuenta ya abierta pide un intento acá:
// 5 cada 15 minutos por cuenta, la misma cuenta para Mi cuenta, el segundo factor y el primer ingreso.

/**
 * Pide un intento antes de comprobar la contraseña: lo anota y devuelve true, o devuelve false si ya no
 * quedan. Contar y anotar van juntos, de a un pedido por cuenta, así varios al mismo tiempo no pasan el tope.
 */
export const pedirIntento = (usuarioId: string) => {
  const clave = claveIntentosFactor(usuarioId)
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${clave}))`)
    const [f] = await tx
      .select({ n: count() })
      .from(intentosIngreso)
      .where(and(eq(intentosIngreso.emailClave, clave), gte(intentosIngreso.creadoEn, sql`now() - interval '15 minutes'`)))
    if ((f?.n ?? 0) >= FACTOR_INTENTOS) return false
    await tx.insert(intentosIngreso).values({ emailClave: clave })
    return true
  })
}

/** La contraseña estaba bien: la cuenta vuelve a cero. */
export const limpiarIntentos = (usuarioId: string) => db.delete(intentosIngreso).where(eq(intentosIngreso.emailClave, claveIntentosFactor(usuarioId)))
