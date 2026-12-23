"use client"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { Boton } from "@/components/ui/Boton"
import { Campo } from "@/components/ui/Campo"
import { Dialogo } from "@/components/ui/Dialogo"
import { Selector } from "@/components/ui/Selector"
import { enterAvanza } from "@/components/ui/use-enter-avanza"
import { comun } from "@/i18n/es/comun"
import { MENSAJES_TABLERO, TEXTO_MAX, TITULO_MAX, type EdicionTarjeta } from "@/lib/tablero"
import { limpiarTexto, pegar } from "@/lib/texto"
import type { ListaId, Persona, Tarjeta } from "./listas"

type Props = {
  tarjeta: Tarjeta | null
  lista: ListaId | null
  abierta: boolean
  alCerrar: () => void
  origen: () => DOMRect | null
  personas: Persona[]
  /** Guarda en el servidor; devuelve si se guardó (se cierra solo entonces). */
  alGuardar: (e: EdicionTarjeta) => Promise<boolean>
}
const NADIE = "nadie"

/**
 * Corregir una tarjeta (D-054): título, texto, quién la tiene y prioridad, en una sola tarjeta centrada. Se abre
 * desde la ficha, que se cierra. El sistema y lo que se respondió al crearla no se cambian.
 */
export function EditarTarjeta({ tarjeta, lista, abierta, alCerrar, origen, personas, alGuardar }: Props) {
  const [cambios, setCambios] = useState(false)
  return (
    <Dialogo abierto={abierta && !!tarjeta} alCerrar={alCerrar} titulo="Editar tarjeta" bajada={pegar("Lo ven los tres socios.")} hayCambios={cambios} ancho="36rem" origen={origen}>
      {tarjeta && lista && <Formulario key={tarjeta.id} t={tarjeta} lista={lista} personas={personas} alCambiar={setCambios} alCerrar={alCerrar} alGuardar={alGuardar} />}
    </Dialogo>
  )
}

function Formulario({ t, lista, personas, alCambiar, alCerrar, alGuardar }: { t: Tarjeta; lista: ListaId; personas: Persona[]; alCambiar: (v: boolean) => void; alCerrar: () => void; alGuardar: Props["alGuardar"] }) {
  const form = useRef<HTMLFormElement>(null)
  const [inicial] = useState(() => ({ titulo: t.titulo, descripcion: t.descripcion ?? "", persona: t.responsable?.id ?? NADIE, prioridad: t.prioridad ? "alta" : "normal" }))
  const [v, setV] = useState(inicial)
  const [falta, setFalta] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const hayCambios = (Object.keys(inicial) as (keyof typeof inicial)[]).some((k) => v[k] !== inicial[k])
  useEffect(() => {
    alCambiar(hayCambios)
    return () => alCambiar(false)
  }, [hayCambios, alCambiar])

  // La ficha que se está cerrando (0,43 s) retiene el foco y el autoFocus se pierde (G-029).
  useEffect(() => {
    const espera = window.setTimeout(() => {
      const f = form.current
      const a = document.activeElement
      if (f && (a === document.body || a === f.closest('[role="dialog"]'))) f.querySelector<HTMLElement>('[name="titulo"]')?.focus({ preventScroll: true })
    }, 520)
    return () => window.clearTimeout(espera)
  }, [])

  const poner = (k: keyof typeof inicial) => (x: string) => setV((a) => ({ ...a, [k]: x }))
  // Quien la tiene puede haber quedado sin cuenta activa: se sigue ofreciendo, para no perderlo al guardar.
  const quienes = t.responsable && !personas.some((p) => p.id === t.responsable!.id) ? [...personas, t.responsable] : personas

  const guardar = async (e: FormEvent) => {
    e.preventDefault()
    if (guardando) return
    if (!limpiarTexto(v.titulo)) {
      setFalta(true)
      form.current?.querySelector<HTMLElement>('[name="titulo"]')?.focus()
      return
    }
    setGuardando(true)
    const ok = await alGuardar({ id: t.id, titulo: v.titulo, descripcion: v.descripcion, responsableId: v.persona === NADIE ? null : v.persona, prioridad: v.prioridad === "alta" })
    setGuardando(false)
    if (ok) alCerrar()
  }

  return (
    <form ref={form} onSubmit={guardar} onKeyDown={enterAvanza} noValidate className="tb-editar">
      <div className="ui-dialogo__campos">
        <Campo
          etiqueta="Título"
          name="titulo"
          valor={v.titulo}
          alCambiar={(x) => {
            setFalta(false)
            poner("titulo")(x)
          }}
          icono="texto"
          max={TITULO_MAX}
          contador="cerca"
          obligatorio
          autoFocus
          error={falta ? MENSAJES_TABLERO.titulo : undefined}
        />
        <Campo etiqueta="Texto (opcional)" name="descripcion" valor={v.descripcion} alCambiar={poner("descripcion")} max={TEXTO_MAX} contador="cerca" multilinea />
        <div className="tb-editar__par">
          {lista !== "dudas" && <Selector etiqueta="La tiene" name="persona" icono="persona" valor={v.persona} alCambiar={poner("persona")} opciones={[...quienes.map((p) => ({ id: p.id, texto: p.nombre })), { id: NADIE, texto: "Nadie todavía" }]} />}
          <Selector etiqueta="Prioridad" name="prioridad" icono="alerta" valor={v.prioridad} alCambiar={poner("prioridad")} opciones={[{ id: "normal", texto: "Normal" }, { id: "alta", texto: "Alta" }]} />
        </div>
      </div>
      <div className="ui-dialogo__acciones ui-dialogo__acciones--pasos">
        <Boton variante="secundaria" onPress={alCerrar}>
          {comun.cancelar}
        </Boton>
        <Boton type="submit" variante="primaria" icono="tilde" cargando={guardando} textoCargando={comun.guardando} isDisabled={!hayCambios}>
          Guardar cambios
        </Boton>
      </div>
    </form>
  )
}
