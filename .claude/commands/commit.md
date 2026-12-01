---
description: Crea un commit con un mensaje que sigue la especificación Conventional Commits
argument-hint: [contexto o pista opcional sobre el cambio]
allowed-tools: Bash(git status:*), Bash(git diff:*), Bash(git log:*), Bash(git add:*), Bash(git commit:*)
---

## Contexto

- Estado del repo: !`git status --short`
- Cambios en staging: !`git diff --cached`
- Cambios sin stage: !`git diff`
- Últimos commits (para imitar el estilo): !`git log --oneline -10`

## Tarea

Crea un commit siguiendo la especificación [Conventional Commits 1.0.0](https://www.conventionalcommits.org/es/v1.0.0/).

Pista del usuario (opcional): $ARGUMENTS

### Formato

```
<tipo>[ámbito opcional][!]: <descripción>

[cuerpo opcional]

[pie(s) opcional(es)]
```

### Tipos permitidos

- `feat`: nueva funcionalidad (SemVer MINOR)
- `fix`: corrección de un bug (SemVer PATCH)
- `docs`: solo documentación
- `style`: formato, sin cambio de lógica (espacios, comas, etc.)
- `refactor`: cambio de código que no corrige un bug ni añade funcionalidad
- `perf`: mejora de rendimiento
- `test`: añadir o corregir tests
- `build`: sistema de build o dependencias
- `ci`: configuración de integración continua
- `chore`: tareas de mantenimiento que no tocan `src` ni tests
- `revert`: revierte un commit anterior

### Reglas

1. La primera línea tiene como máximo 72 caracteres, en minúsculas, en imperativo y sin punto final.
2. El ámbito, si aplica, va entre paréntesis y describe la zona del código (por ejemplo `feat(vendehumos): ...`).
3. El cuerpo explica el *qué* y el *porqué*, no el *cómo*. Se separa de la descripción con una línea en blanco.
4. Cambio incompatible (breaking change): añade `!` tras el tipo/ámbito y/o un pie `BREAKING CHANGE: <explicación>`.
5. Pies en formato `Token: valor` (por ejemplo `Refs: #123`, `Closes: #45`).
6. Si los cambios mezclan varios propósitos independientes, propón dividirlos en varios commits y haz commits separados con `git add` de los archivos correspondientes.
7. Escribe el mensaje en el mismo idioma que el historial del repo; si no hay historial, en español. Los tipos y tokens (`feat`, `BREAKING CHANGE`...) siempre en inglés.

### Pasos

1. Analiza los cambios. Si no hay nada en staging, haz `git add` de los archivos relevantes (nunca archivos con secretos como `.env`).
2. Elige el tipo y el ámbito que mejor describan el cambio.
3. Usa la tool `AskUserQuestion` para preguntarle al usuario si el mensaje le parece correcto. Si no, entonces redacta otro y le vuelves a preguntar. Cuando te de el ok, sigue con los siguientes pasos.
4. Redacta el mensaje y créalo con `git commit` (usa varios `-m` o un heredoc para cuerpo y pies).
5. Muestra el mensaje final y el resultado de `git status`. No hagas `git push`.
