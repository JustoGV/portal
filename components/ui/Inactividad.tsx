"use client"
import { useRouter } from "next/navigation"
import { useEffect } from "react"
import { avisarUso } from "@/acciones/sesion"
import { authClient } from "@/lib/auth-client"
import { AVISAR_CADA, vencida } from "@/lib/inactividad"

const CLAVE = "portal:actividad"
const EXPIRADO = "/ingresar?motivo=expirado"

/**
 * Cierre de sesión por inactividad (docs/reglas/10 §2.5, D-051). Cuenta como uso un toque, una tecla, la rueda
 * o el puntero, en cualquier pestaña: la última actividad se comparte por localStorage con una marca
 * que incluye el inicio de la sesión, así una marca vieja nunca cierra una sesión nueva. Un refresco
 * automático no es uso, y abrir el portal tampoco: primero se mira si ya venció. Si el almacenamiento está
 * bloqueado, cada pestaña cuenta sola. El servidor lleva su propia cuenta (dal/sesion.ts): con uso real se le
 * avisa, para no cerrarle la sesión a quien trabaja mucho rato en la misma página.
 */
export function Inactividad({ minutos, inicioSesion }: { minutos: number | null; inicioSesion: number }) {
  const router = useRouter()
  useEffect(() => {
    let cerrando = false
    let escrito = 0
    let avisado = Date.now() // la carga de la página ya le contó al servidor

    const guardada = () => {
      try {
        const v = JSON.parse(localStorage.getItem(CLAVE) ?? "null") as { inicio?: number; ultima?: number } | null
        if (v?.inicio === inicioSesion && typeof v.ultima === "number") return v.ultima
      } catch {
        /* almacenamiento bloqueado: cuenta esta pestaña sola */
      }
      return null
    }
    let ultima = guardada() ?? Date.now()

    const vencio = () => {
      if (!vencida(Date.now() - ultima, minutos)) return false
      ultima = Math.max(ultima, guardada() ?? 0) // otra pestaña pudo haber tenido uso
      return vencida(Date.now() - ultima, minutos)
    }
    const salir = () => {
      router.replace(EXPIRADO)
      router.refresh()
    }
    const revisar = async () => {
      if (cerrando || !vencio()) return
      cerrando = true
      try {
        await authClient.signOut()
      } finally {
        salir()
      }
    }
    const avisar = async () => {
      try {
        const r = await avisarUso()
        if (!r.ok && r.sesion === "vencida" && !cerrando) {
          cerrando = true
          salir()
        }
      } catch {
        /* sin conexión: se avisa en el próximo uso, dentro de 4 minutos */
      }
    }
    const uso = () => {
      if (cerrando) return
      // Al despertar la computadora, el puntero se mueve antes de que corra el reloj: no puede renovar lo vencido.
      if (vencio()) return void revisar()
      ultima = Date.now()
      if (ultima - escrito >= 5000) {
        escrito = ultima
        try {
          localStorage.setItem(CLAVE, JSON.stringify({ inicio: inicioSesion, ultima }))
        } catch {
          /* idem */
        }
      }
      if (ultima - avisado >= AVISAR_CADA) {
        avisado = ultima
        void avisar()
      }
    }
    const visible = () => document.visibilityState === "visible" && void revisar()

    uso()
    const eventos = ["pointerdown", "keydown", "wheel", "pointermove", "touchstart"] as const
    eventos.forEach((e) => window.addEventListener(e, uso, { passive: true }))
    document.addEventListener("visibilitychange", visible)
    const reloj = window.setInterval(revisar, 30_000)
    return () => {
      eventos.forEach((e) => window.removeEventListener(e, uso))
      document.removeEventListener("visibilitychange", visible)
      window.clearInterval(reloj)
    }
  }, [minutos, inicioSesion, router])
  return null
}
