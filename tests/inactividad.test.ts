import { describe, expect, it } from "vitest"
import { ANOTAR_CADA, AVISAR_CADA, MARGEN_SERVIDOR, vencida, vencidaEnServidor } from "@/lib/inactividad"

const MIN = 60_000

describe("cierre por inactividad (D-051)", () => {
  it("en el navegador vence justo al cumplirse los minutos", () => {
    expect(vencida(30 * MIN - 1, 30)).toBe(false)
    expect(vencida(30 * MIN, 30)).toBe(true)
  })

  it("el servidor espera el margen", () => {
    expect(vencidaEnServidor(30 * MIN + MARGEN_SERVIDOR - 1, 30)).toBe(false)
    expect(vencidaEnServidor(30 * MIN + MARGEN_SERVIDOR, 30)).toBe(true)
  })

  it("«Nunca» no vence", () => {
    expect(vencida(365 * 24 * 60 * MIN, null)).toBe(false)
    expect(vencidaEnServidor(365 * 24 * 60 * MIN, null)).toBe(false)
  })

  it("el margen cubre lo que puede atrasar la marca, y nunca se confunde con uso reciente", () => {
    expect(MARGEN_SERVIDOR).toBeGreaterThanOrEqual(AVISAR_CADA + ANOTAR_CADA)
    expect(vencidaEnServidor(ANOTAR_CADA, 30)).toBe(false)
  })
})
