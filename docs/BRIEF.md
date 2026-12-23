# BRIEF — portal-cess-gvg

## 1. El problema

Los socios tienen varios proyectos, cada uno con su dirección web, y no hay un solo lugar donde estén todas. Hoy cada link vive donde quedó: favoritos, chats, notas. Cuesta encontrarlo cuando hace falta.

## 2. El objetivo

Un portal interno con **la lista de los proyectos**: cada uno con su nombre y, cuando lo tiene, su link (D-053). Se entra, se encuentra el proyecto y un click lo abre.

**Sale bien si:**
- los tres socios usan el portal como el único lugar donde buscan el link de un proyecto;
- encontrar un proyecto y abrirlo lleva un par de segundos (buscar por nombre o con `Ctrl+K`, Enter);
- ningún link se pierde: lo que ya no se usa se archiva, no se borra.

## 3. Los usuarios

| Quién | Cuántos | Qué hace |
|---|---|---|
| Los tres socios (Mateo, Justo y Claudio; D-020) | 3 | Ven la misma lista. Los tres pueden agregar, editar, archivar y restaurar proyectos, y administrar las cuentas |

Es **solo interno**: no hay registro abierto ni usuarios de afuera. Un solo rol (`admin`) para empezar (`D-002`).

## 4. Alcance

**Entra:**
- Ingreso con email y contraseña, sin segundo factor (D-013).
- La lista de proyectos: nombre, link opcional (D-053), descripción corta opcional, grupo opcional. Búsqueda, filtro por grupo, activos o archivados, paginación en el servidor.
- Alta y edición en una tarjeta centrada. Aviso en vivo si el nombre o el link ya existen.
- Archivar y restaurar (nunca borrar).
- Abrir un proyecto: el click abre su link **en una pestaña nueva** (`D-004`).
- Búsqueda rápida `Ctrl+K`: escribir parte del nombre, Enter y se abre.
- Grupos: crearlos desde el formulario del proyecto y renombrarlos o archivarlos desde su pantalla.
- Cuentas: alta de una cuenta con contraseña inicial, desactivarla, darle una contraseña inicial nueva, y el tiempo de cierre por inactividad.

**Queda afuera (por ahora):**
- Dirección corta del portal que redirige (`/ir/<proyecto>`). Se descartó en la entrevista (respuesta 3: opción a). Se puede sumar después como unidad propia.
- Varios links por proyecto (producción, prueba, repo), íconos o colores por proyecto, notas largas.
- Roles de solo lectura o más usuarios.
- Recuperación de contraseña por mail (no hay servicio de mail: la resuelve otro de los socios con una contraseña inicial nueva).
- Revisar si un link está caído.

## 5. Lo que falta y quién lo pasa

| Falta | Quién | Dónde espera |
|---|---|---|
| Confirmar segundo factor obligatorio y cierre por inactividad de 8 h | Justo | `OQ-001` |
| Dueño de las cuentas de GitHub, Vercel y Neon (y Sentry) | Justo | `OQ-002` |
| Dominio, o seguir con `.vercel.app` | Justo | `OQ-003` |
| Marca: colores, logo, tipografía | Justo | `OQ-004`, `{{CONFIRMAR}}` en `docs/DISENO.md` |
| Prioridad y fecha | Justo | `OQ-005` |
| El nombre que se muestra en la pantalla y qué significan "CESS" y "GVG" | Justo | `OQ-006`, `{{CONFIRMAR}}` en el login y en la barra |
| Dónde y cómo se mira el portal (escritorio, teléfono, luz) | Justo | `OQ-007`, párrafo de `docs/DISENO.md` |
