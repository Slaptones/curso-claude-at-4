---
name: plan-feature
description: Genera un plan de implementación en la carpeta plans/ para desarrollar una nueva funcionalidad o arreglar un bug, siguiendo TDD y la plantilla assets/template.md. Úsala cuando el usuario pida planificar una funcionalidad, una issue o la corrección de un bug antes de programarlo.
argument-hint: "[num_issue] <descripción de la funcionalidad o bug>"
---

# plan-feature

Genera un plan de implementación para una funcionalidad nueva o la corrección de un bug. **No escribas código de producción ni tests en esta skill**: el único resultado es el archivo del plan.

Petición del usuario: $ARGUMENTS

## Pasos

### 1. Entender la petición

- Identifica si es una **funcionalidad** (`feat`) o un **bug** (`fix`).
- Identifica el **número de issue**. Si no aparece en la petición, pregúntalo con `AskUserQuestion`. Si el usuario no tiene issue, usa `sin-issue`.
- Si la petición es tan ambigua que no puedes planificar nada útil, pregunta antes de seguir. Las dudas menores no bloquean: anótalas en la sección de dudas abiertas del plan.

### 2. Investigar el código

Antes de escribir el plan, lee lo necesario para que las tareas sean concretas:

- `CLAUDE.md`: convenciones del proyecto (capas routes → controllers → services → repositories, funciones en snake_case, sin `;` salvo que sean necesarios...) y la documentación que indique leer según el tema (por ejemplo `api-pagination.md` si toca paginación).
- Los archivos que se van a tocar, y otros parecidos que sirvan de ejemplo.
- Cómo se ejecutan los tests (`package.json`). Si todavía no hay framework de tests, la primera tarea del plan tiene que configurarlo (por ejemplo `node:test` + `supertest` importando `src/app.js`), y la elección se apunta en las decisiones tomadas.
- En un bug: reproduce o localiza la causa, y explícala en la sección de contexto.

### 3. Redactar el plan

Copia la estructura de [assets/template.md](assets/template.md) y rellena **todas** sus secciones. Las secciones obligatorias son:

1. **Título y metadatos**
2. **Objetivo**
3. **Alcance**: qué entra y qué queda fuera
4. **Contexto**: estado actual del código y archivos implicados
5. **Tareas**
6. **Criterios de aceptación**
7. **Decisiones tomadas**: lo que decidiste por tu cuenta sin preguntar
8. **Dudas abiertas**: preguntas para el usuario

Reglas para las tareas:

- Cada tarea se puede hacer en **5-10 minutos como máximo**. Si una tarea se alarga, divídela.
- Se aplica **TDD**. Cada tarea sigue el ciclo:
  1. **Red**: el test que hay que escribir primero, con su código, y por qué tiene que fallar.
  2. **Green**: el código mínimo de producción que lo hace pasar.
  3. **Refactor** (opcional): limpieza sin cambiar el comportamiento.
  4. **Verificación**: el comando que lo comprueba (por ejemplo `npm test`).
- Incluye el **código real** de los tests y de la implementación, no descripciones vagas. Respeta las convenciones del proyecto.
- Indica en cada tarea los archivos que se crean o modifican.
- Ordena las tareas para que el código funcione después de cada una (de la capa más interna a la más externa: repository → service → controller → route).
- Usa casillas `- [ ]` para que el plan sirva de seguimiento.

Reglas para los criterios de aceptación:

- Tienen que ser verificables: una petición y su respuesta esperada, o un test que tiene que pasar.

Reglas para las decisiones y las dudas:

- Cada decisión indica qué se decidió, por qué y qué alternativa se descartó.
- Cada duda indica qué opción se ha tomado de forma provisional en el plan, para que el usuario solo tenga que confirmarla o cambiarla.

### 4. Guardar el plan

- Carpeta: `plans/` en la raíz del proyecto (créala si no existe).
- Nombre: `<fecha>-<num_issue>-<breve-descripcion>.md`
  - `<fecha>`: fecha de hoy en formato `YYYY-MM-DD`.
  - `<num_issue>`: número de la issue sin `#`, o `sin-issue`.
  - `<breve-descripcion>`: 2-5 palabras en kebab-case, minúsculas, sin tildes ni ñ.
  - Ejemplo: `plans/2026-11-24-42-filtrar-por-categoria.md`
- Si ya existe un archivo con ese nombre, no lo sobrescribas: pregunta al usuario.

### 5. Responder al usuario

Dale el enlace al plan, cuántas tareas tiene y la lista de **dudas abiertas**, para que pueda contestarlas directamente. No empieces a implementar hasta que el usuario lo pida.
