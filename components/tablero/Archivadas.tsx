"use client"
import { Boton } from "@/components/ui/Boton"
import { Dialogo } from "@/components/ui/Dialogo"
import { ARCHIVADAS_MAX } from "@/lib/tablero"
import { pegar } from "@/lib/texto"
import { fechaCorta, LISTAS, type Archivada } from "./listas"

type Props = {
  abierta: boolean
  alCerrar: () => void
  origen: () => DOMRect | null
  /** undefined mientras se traen del servidor. */
  datos: { archivadas: Archivada[]; hayMas: boolean } | undefined
  error: string | null
  alReintentar: () => void
  /** La que se está restaurando. */
  restaurando: string | null
  alRestaurar: (id: string) => void
}

const cuando = (iso: string) => {
  const f = fechaCorta(iso)
  return f === "hoy" || f === "ayer" ? f : `el ${f}`
}

/** Las tarjetas que salieron del tablero (D-054), de la última a la primera: quién la archivó, cuándo, y restaurarla. */
export function Archivadas({ abierta, alCerrar, origen, datos, error, alReintentar, restaurando, alRestaurar }: Props) {
  return (
    <Dialogo abierto={abierta} alCerrar={alCerrar} titulo="Archivadas" bajada={pegar("Al restaurar una, vuelve arriba de su lista.")} ancho="44rem" origen={origen}>
      {error ? (
        <div className="tb-archivo__estado" role="alert">
          <p>{pegar(error)}</p>
          <Boton variante="secundaria" onPress={alReintentar}>
            Reintentar
          </Boton>
        </div>
      ) : !datos ? (
        <div className="tb-archivo" role="status" aria-label="Cargando las archivadas">
          {[0, 1, 2].map((i) => (
            <div key={i} className="ui-skeleton tb-archivo__hueco" />
          ))}
        </div>
      ) : datos.archivadas.length === 0 ? (
        <p className="tb-archivo__estado">Todavía no hay tarjetas archivadas.</p>
      ) : (
        <>
          <ul className="tb-archivo" aria-label="Tarjetas archivadas" tabIndex={0}>
            {datos.archivadas.map((a) => (
              <li key={a.id} className="tb-archivo__fila">
                <span className="tb-archivo__franja" data-tono={a.tono} aria-hidden="true" />
                <div className="tb-archivo__textos">
                  <p className="tb-archivo__titulo">{pegar(a.titulo)}</p>
                  <p className="tb-archivo__dato">
                    <span>{LISTAS.find((l) => l.id === a.lista)!.titulo}</span> · <span>{a.servicio}</span>
                  </p>
                  <p className="tb-archivo__dato">
                    <span>{a.quien}</span>, <span>{cuando(a.archivada)}</span>
                  </p>
                </div>
                <Boton variante="secundaria" icono="restaurar" aria-label={`Restaurar «${a.titulo}»`} cargando={restaurando === a.id} textoCargando="Restaurando…" isDisabled={restaurando !== null} onPress={() => alRestaurar(a.id)}>
                  Restaurar
                </Boton>
              </li>
            ))}
          </ul>
          {datos.hayMas && <p className="tb-archivo__dato tb-archivo__mas">{pegar(`Se ven las últimas ${ARCHIVADAS_MAX}.`)}</p>}
        </>
      )}
    </Dialogo>
  )
}
