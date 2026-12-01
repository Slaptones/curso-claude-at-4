# <Título del plan>

| Campo | Valor |
|---|---|
| Fecha | YYYY-MM-DD |
| Issue | #<num_issue> \| sin-issue |
| Tipo | feat \| fix |
| Estado | Borrador |
| Rama | `<num_issue>-<breve-descripcion>` (sale de `development`) |
| Estimación | <n> tareas · ~<minutos> min |

## Objetivo

<Una o dos frases: qué problema se resuelve o qué funcionalidad se añade, y para quién.>

## Alcance

**Incluye:**

- <Qué se va a hacer>

**No incluye:**

- <Qué queda fuera de forma explícita>

## Contexto

<Estado actual del código relacionado. En un bug: cómo se reproduce, la causa encontrada y el comportamiento esperado.>

**Archivos implicados:**

- `<ruta>`: <qué papel tiene y qué cambia>

**Documentación aplicable:**

- `<ruta del doc o convención de CLAUDE.md>`: <por qué aplica>

## Tareas

> Cada tarea dura 5-10 min como máximo y sigue TDD: primero el test (red), luego el código mínimo (green) y, si hace falta, el refactor.

### Tarea 1: <nombre corto>

- [ ] Hecha

**Archivos:** `<ruta>` (crear | modificar)

**Red: test que falla**

```js
// <ruta del test>
```

Falla porque: <motivo>

**Green: implementación mínima**

```js
// <ruta del código>
```

**Refactor:** <qué limpiar, o "no aplica">

**Verificación:** `<comando>` → <resultado esperado>

---

### Tarea 2: <nombre corto>

- [ ] Hecha

<Misma estructura que la tarea 1.>

## Criterios de aceptación

- [ ] <Dado / cuando / entonces, o una petición con su respuesta esperada>
- [ ] Todos los tests pasan con `npm test`
- [ ] El código sigue las convenciones de `CLAUDE.md`

## Decisiones tomadas

| # | Decisión | Motivo | Alternativa descartada |
|---|---|---|---|
| 1 | <qué se decidió> | <por qué> | <qué otra opción había> |

## Dudas abiertas

| # | Pregunta | Opción provisional en el plan |
|---|---|---|
| 1 | <pregunta para el usuario> | <qué se ha supuesto mientras tanto> |
