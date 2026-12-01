---
name: implement-plan
description: Implementa un plan de la carpeta plans/ (generado con plan-feature) tarea a tarea con TDD estricto, marcando cada tarea como hecha, haciendo un commit por tarea y verificando todos los criterios de aceptación. Úsala cuando el usuario pida implementar o ejecutar un plan.
argument-hint: "<ruta al plan, p. ej. plans/2026-11-24-42-filtrar-por-categoria.md>"
---

# implement-plan

Implementa el plan indicado tarea a tarea, con TDD estricto, hasta cumplir todos sus criterios de aceptación.

Plan a implementar: $ARGUMENTS

## 0. Preparación

1. **Localiza el plan.** Si `$ARGUMENTS` está vacío o no existe, lista los archivos de `plans/` y pregunta con `AskUserQuestion` cuál implementar.
2. **Léelo entero**: objetivo, alcance, contexto, tareas, criterios, decisiones y dudas. Lee también `CLAUDE.md` y los archivos implicados.
3. **Revisa las dudas abiertas.** Si alguna cambia lo que hay que implementar y no tiene respuesta, pregunta con `AskUserQuestion` antes de empezar. Si el usuario no responde o prefiere seguir, aplica la opción provisional del plan y apunta en la duda que se ha aplicado.
4. **Comprueba el estado de git.** El árbol de trabajo tiene que estar limpio. Si hay cambios ajenos al plan, pregunta qué hacer con ellos: no los mezcles en tus commits.
5. **Rama.** Todo el trabajo se hace en una rama propia que sale de `development`:
   - **Nombre de la rama:** el nombre del archivo del plan sin la fecha ni la extensión `.md`. Ejemplo: `plans/2026-11-24-42-filtrar-por-categoria.md` → `42-filtrar-por-categoria`.
   - Si la rama ya existe (porque se está reanudando el plan), cámbiate a ella con `git switch <rama>` y sigue en el paso 6.
   - Si no existe `development`, créala primero a partir de `main`: `git switch main` y después `git switch -c development`.
   - Crea la rama del plan desde `development`: `git switch development` y después `git switch -c <rama>`.
   - No hagas commits directamente en `main` ni en `development`.
6. **Reanudar.** Las tareas ya marcadas `- [x]` están hechas: empieza por la primera sin marcar. Cambia el **Estado** de los metadatos del plan a `En curso`.

## 1. Bucle por tarea (TDD estricto)

Haz las tareas **en orden y de una en una**. Para cada tarea:

### Red

1. Escribe **solo el test** de la tarea. Toma como base el código del plan y adáptalo si el código real lo requiere.
2. Ejecuta los tests y **comprueba que el nuevo test falla, y que falla por el motivo esperado**: una aserción o una función que no existe, no un error de sintaxis o de configuración.
   - Si pasa sin haber tocado el código de producción, el test no sirve: corrígelo hasta que falle por el motivo correcto, o, si la funcionalidad ya existía, apúntalo y consúltalo con el usuario.
   - Si falla por un motivo distinto del esperado, arregla el test antes de seguir.

### Green

3. Escribe el **código mínimo** de producción para que el test pase. No añadas nada que no pida un test.
4. Ejecuta **todos** los tests: tienen que pasar todos, no solo el nuevo.

### Refactor

5. Si el plan indica refactor, o el código lo pide, limpia sin cambiar el comportamiento y vuelve a ejecutar todos los tests.

### Cerrar la tarea

6. Ejecuta la **verificación** de la tarea y comprueba que da el resultado esperado.
7. Marca la tarea en el plan: `- [ ] Hecha` → `- [x] Hecha`. Si te has desviado del plan, añade debajo una nota breve (`> Nota: ...`) con qué cambió y por qué.
8. Haz **un commit con los tests, el código y el plan actualizado de esa tarea**:
   - `git add` solo de los archivos de la tarea y del plan. Nunca `git add -A`.
   - Mensaje en [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/), en español, con el tipo del plan (`feat`/`fix`, o `test`/`build`/`chore` si la tarea es solo de tests o de configuración) y un ámbito:
     ```
     feat(vendehumos): <qué hace la tarea, en imperativo>

     Tarea <n> del plan <nombre-del-plan>.

     Refs: #<num_issue>
     ```
     Omite `Refs` si es `sin-issue`.
   - Haz el commit directamente con `git commit`, sin pedir confirmación del mensaje para cada tarea.
   - No hagas `git push`.

### Reglas del bucle

- No empieces la siguiente tarea con tests en rojo.
- No modifiques ni borres tests de tareas anteriores para que algo pase. Si un test anterior era incorrecto, arréglalo en un commit aparte y explícalo.
- Respeta las convenciones de `CLAUDE.md`: capas routes → controllers → services → repositories, funciones en snake_case, sin `;` salvo que sean necesarios.
- Si una tarea es mucho mayor de lo previsto, divídela en subtareas en el plan, marcando y commiteando cada una.
- Si te bloqueas (el plan contradice el código, falta información o una decisión es del usuario), para y pregunta con `AskUserQuestion`. No inventes requisitos.

## 2. Criterios de aceptación

Cuando todas las tareas estén marcadas:

1. Comprueba **cada criterio** de la sección "Criterios de aceptación" de uno en uno, con evidencia real:
   - Tests: ejecuta `npm test`.
   - Comportamiento HTTP: arranca el servidor con una base de datos temporal (`DB_PATH` apuntando al directorio temporal) y haz las peticiones con `curl`. No uses `vendehumos.db`. Para el servidor al terminar.
   - Convenciones: revisa el diff completo de la rama (`git diff development...HEAD`).
2. Marca `- [x]` cada criterio según lo verifiques.
3. Si un criterio falla, **no lo marques**. Añade al plan una tarea nueva para corregirlo y resuélvela con el mismo bucle TDD (test que reproduce el fallo, arreglo y commit). Después vuelve a verificar **todos** los criterios.
4. **No termines hasta que todos los criterios estén marcados.** Si alguno no se puede cumplir sin una decisión del usuario, para y pregunta.
5. Cuando estén todos, cambia el **Estado** del plan a `Implementado` y haz un último commit con el plan:
   ```
   docs(plans): marca como implementado el plan <nombre-del-plan>
   ```

## 3. Informe final

Responde al usuario con:

- La rama y la lista de commits creados (`git log --oneline development..HEAD`).
- Las tareas hechas y las notas de desviación respecto al plan, si las hay.
- Cada criterio de aceptación con cómo se verificó.
- Las dudas abiertas en las que se aplicó la opción provisional, para que el usuario las confirme.
