// Los tiempos del cierre por inactividad (docs/reglas/10 §2.5, D-051). El navegador cierra justo al cumplirse
// los minutos configurados, porque ve cada toque. El servidor ve solo pedidos y avisos, así que espera el margen.
const MINUTO = 60_000

/** El servidor anota el último uso como mucho una vez por minuto. */
export const ANOTAR_CADA = MINUTO
/** Con uso real, el navegador avisa al servidor como mucho cada 4 minutos. */
export const AVISAR_CADA = 4 * MINUTO
/** Lo más que puede atrasar la marca del servidor respecto del uso real: un aviso más una anotación. */
export const MARGEN_SERVIDOR = AVISAR_CADA + ANOTAR_CADA

/** ¿Venció? `minutos` en null es «Nunca». */
export const vencida = (sinUso: number, minutos: number | null) => minutos !== null && sinUso >= minutos * MINUTO
export const vencidaEnServidor = (sinUso: number, minutos: number | null) => vencida(sinUso - MARGEN_SERVIDOR, minutos)
