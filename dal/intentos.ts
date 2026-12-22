import "server-only"
import { and, count, eq, gte, lt, sql } from "drizzle-orm"
import { db } from "@/db"
import { intentosIngreso } from "@/db/schema"
import { claveIntentosFactor, FACTOR_INTENTOS } from "@/lib/cuenta"

// Los intentos de contraseña: 5 cada 15 minutos (D-050, D-052). Hay dos conteos por cuenta: el del ingreso, por
// mail, que usa lib/auth.ts; y el de una cuenta ya abierta, por usuario, para toda acción que comprueba la
// contraseña (Mi cuenta, el segundo factor y el primer ingreso), porque auth.api no pasa por los límites de la ruta.

/**
 * Pide un intento antes de comprobar la contraseña: lo anota y devuelve true, o devuelve false si ya no
 * quedan. Contar y anotar van juntos, de a un pedido por clave, así varios al mismo tiempo no pasan el tope.
 */
const pedir = (clave: string) =>
  db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${clave}))`)
    const [f] = await tx
      .select({ n: count() })
      .from(intentosIngreso)
      .where(and(eq(intentosIngreso.emailClave, clave), gte(intentosIngreso.creadoEn, sql`now() - interval '15 minutes'`)))
    if ((f?.n ?? 0) >= FACTOR_INTENTOS) return false
    await tx.insert(intentosIngreso).values({ emailClave: clave })
    return true
  })
const limpiar = (clave: string) => db.delete(intentosIngreso).where(eq(intentosIngreso.emailClave, clave))

/** Un intento con la cuenta ya abierta. */
export const pedirIntento = (usuarioId: string) => pedir(claveIntentosFactor(usuarioId))
/** La contraseña estaba bien: la cuenta vuelve a cero. */
export const limpiarIntentos = (usuarioId: string) => limpiar(claveIntentosFactor(usuarioId))

/** Un intento de ingreso. El mail llega validado y en minúsculas: nunca choca con la clave de una cuenta abierta. */
export const pedirIngreso = (email: string) => pedir(email)
/** Entró bien: su mail vuelve a cero y, de paso, se borran los intentos de cualquiera que tengan más de un día. */
export const limpiarIngreso = async (email: string) => {
  await limpiar(email)
  await db.delete(intentosIngreso).where(lt(intentosIngreso.creadoEn, sql`now() - interval '1 day'`))
}
