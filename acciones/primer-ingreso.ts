"use server"
import { APIError } from "better-auth/api"
import { eq } from "drizzle-orm"
import { headers } from "next/headers"
import { db } from "@/db"
import { auditoria, usuarios } from "@/db/schema"
import { limpiarIntentos, pedirIntento } from "@/dal/intentos"
import { sesion, usuarioPorAuthId } from "@/dal/sesion"
import { comun } from "@/i18n/es/comun"
import { ingreso } from "@/i18n/es/ingreso"
import { erroresPorCampo, type EstadoFormulario, type Resultado } from "@/lib/acciones"
import { auth } from "@/lib/auth"
import { esquemaClaveNueva, MENSAJES_CUENTA } from "@/lib/cuenta"

/**
 * Cambiar la contraseña inicial (docs/reglas/10 §2.6). Pide sesión pero no el segundo factor, porque
 * es justamente el paso anterior a activarlo. Límite: 5 intentos cada 15 minutos por cuenta (dal/intentos.ts).
 */
export async function cambiarClaveInicial(_: EstadoFormulario, datos: FormData): Promise<Resultado> {
  const s = await sesion()
  if (!s) return { ok: false, mensaje: comun.sesionVencida, sesion: "vencida" }
  const u = await usuarioPorAuthId(s.user.id)
  if (!u || !u.activo) return { ok: false, mensaje: comun.sesionVencida, sesion: "vencida" }
  if (!u.debeCambiarClave) return { ok: true }

  const r = esquemaClaveNueva.safeParse(Object.fromEntries(datos))
  if (!r.success) return { ok: false, mensaje: comun.datoMalTexto, errores: erroresPorCampo(r.error.issues) }

  if (!(await pedirIntento(u.id))) return { ok: false, mensaje: ingreso.demasiados }
  try {
    await auth.api.changePassword({
      body: { currentPassword: r.data.actual, newPassword: r.data.nueva, revokeOtherSessions: true },
      headers: await headers(),
    })
  } catch (e) {
    if (e instanceof APIError) {
      return { ok: false, mensaje: MENSAJES_CUENTA.claveActualMal, errores: { actual: MENSAJES_CUENTA.claveActualMal } }
    }
    throw e
  }
  await limpiarIntentos(u.id)
  await db.update(usuarios).set({ debeCambiarClave: false }).where(eq(usuarios.id, u.id))
  await db.insert(auditoria).values({ usuarioId: u.id, accion: "usuario.cambiar-clave-inicial", tabla: "usuarios", filaId: u.id })
  return { ok: true }
}
