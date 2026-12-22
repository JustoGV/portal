import "server-only"
import { eq } from "drizzle-orm"
import { headers } from "next/headers"
import { cache } from "react"
import { db } from "@/db"
import { authSession, usuarios } from "@/db/schema"
import { auth } from "@/lib/auth"
import { ANOTAR_CADA, vencidaEnServidor } from "@/lib/inactividad"
import { leerConfiguracion } from "./configuracion"

/**
 * La sesión, una vez por pedido (docs/reglas/09 §2.1). Acá también corre el cierre por inactividad del servidor
 * (D-051): si pasó el tiempo sin uso, la sesión se borra y el pedido sigue como si no hubiera; si no, se anota
 * el uso. La marca es `auth_session.updated_at`: better-auth no la toca (`disableSessionRefresh` en lib/auth.ts).
 */
export const sesion = cache(async () => {
  const s = await auth.api.getSession({ headers: await headers() })
  if (!s) return null
  const sinUso = Date.now() - new Date(s.session.updatedAt).getTime()
  if (sinUso < ANOTAR_CADA) return s
  const { inactividadMinutos } = await leerConfiguracion()
  if (vencidaEnServidor(sinUso, inactividadMinutos)) {
    await db.delete(authSession).where(eq(authSession.id, s.session.id))
    return null
  }
  await db.update(authSession).set({ updatedAt: new Date() }).where(eq(authSession.id, s.session.id))
  return s
})

/** La fila que manda en los permisos, una vez por pedido. */
export const usuarioPorAuthId = cache(async (authUserId: string) => {
  const [u] = await db.select().from(usuarios).where(eq(usuarios.authUserId, authUserId)).limit(1)
  return u ?? null
})

export type Usuario = typeof usuarios.$inferSelect
