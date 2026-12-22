"use server"
import { exigir } from "@/dal/guard"
import { rechazo, type Resultado } from "@/lib/acciones"

/**
 * El navegador avisa que hubo uso real (Inactividad.tsx), para quien trabaja sin cambiar de página. No recibe
 * nada: el guard lee la sesión y ahí mismo se anota el uso, o se cierra si ya había vencido (dal/sesion.ts).
 */
export async function avisarUso(): Promise<Resultado> {
  try {
    await exigir("proyectos.ver")
  } catch (e) {
    return rechazo(e)
  }
  return { ok: true }
}
