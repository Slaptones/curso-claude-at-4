# Formulario de platos accesible con teclado (WCAG 2.2 AA)

| Campo | Valor |
|---|---|
| Fecha | 2026-11-24 |
| Issue | sin-issue |
| Tipo | feat |
| Estado | Borrador |
| Rama | `sin-issue-accesibilidad-form-platos` (sale de `development`) |
| Estimación | 12 tareas · ~100 min |

## Objetivo

Que un administrador o gerente pueda crear y editar platos en `web-admin` usando solo el teclado: orden de tabulación lógico, foco siempre visible y errores comprensibles, cumpliendo WCAG 2.2 nivel AA. Un vídeo grabado con Playwright demostrará el recorrido completo.

## Alcance

**Incluye:**

- Formulario de creación y edición de platos de `web-admin` (`dish-form`): semántica (`<form>`, `<label>`, `<button>`, `<fieldset>`), validación en cliente con mensajes de error accesibles, gestión del foco y estilos de foco visible.
- Configuración de tests unitarios en `web-admin` (no existen todavía).
- Configuración de Playwright y un test e2e que graba el vídeo del recorrido con teclado.

**No incluye:**

- Otros formularios o pantallas de `web-admin` (ingredientes, restaurantes, empleados, listados) ni el menú lateral del shell.
- Cambios en los estilos globales (`styles.css`, `web-shared/base.css`): el foco visible se define en el CSS del componente.
- Revisión de contraste de color del tema (ver duda 3).
- Cambios en la API.

## Contexto

El formulario actual ([dish-form.component.html](../packages/web-admin/src/app/features/dishes/pages/dish-form/dish-form.component.html)) es inaccesible con teclado y con lector de pantalla:

| Problema | Criterio WCAG 2.2 incumplido |
|---|---|
| No hay `<form>`: Enter no envía nada | 2.1.1 Teclado |
| "Guardar", "Cancelar", "Añadir ingrediente" y "Eliminar ingrediente" son `<div (click)>`: no reciben foco ni responden a Enter/Espacio | 2.1.1 Teclado, 4.1.2 Nombre, función, valor |
| Las etiquetas son `<div class="fake-label">`, no `<label for>`; el selector y la cantidad de ingredientes no tienen etiqueta | 1.3.1 Información y relaciones, 3.3.2 Etiquetas o instrucciones |
| El título es `<div class="fake-title">`, no un encabezado | 1.3.1, 2.4.6 Encabezados y etiquetas |
| El enlace "volver" solo tiene un icono, sin nombre accesible | 2.4.4 Propósito de los enlaces, 4.1.2 |
| No hay validación en cliente: el único error es el mensaje genérico de la API, sin `role="alert"` ni relación con el campo | 3.3.1 Identificación de errores, 3.3.3 Sugerencias ante errores, 4.1.3 Mensajes de estado |
| Al eliminar un ingrediente, el botón desaparece y el foco se pierde | 2.4.3 Orden del foco |
| `button { outline: none }` en los estilos globales y los `div` clicables no tienen ningún estilo de foco | 2.4.7 Foco visible |

La API ya valida nombre obligatorio (`DishNameRequiredError`) y precio positivo (`InvalidPriceError`) en `packages/api/src/services/dish.service.ts`. La validación en cliente replica esas dos reglas.

`web-admin` no tiene tests: `tsconfig.spec.json` ya declara `vitest/globals`, pero `angular.json` no tiene target `test`, y no están instalados `jsdom` ni Playwright.

**Archivos implicados:**

- `packages/web-admin/src/app/features/dishes/pages/dish-form/dish-form.component.html`: reescritura semántica.
- `packages/web-admin/src/app/features/dishes/pages/dish-form/dish-form.component.ts`: validación, gestión del foco y mensajes de estado.
- `packages/web-admin/src/app/features/dishes/pages/dish-form/dish-form.component.css`: estilos de foco visible, errores y `.sr-only`.
- `packages/web-admin/src/app/features/dishes/pages/dish-form/dish-form.component.spec.ts` (nuevo): tests unitarios.
- `packages/web-admin/angular.json` y `packages/web-admin/package.json`: target y script `test`, dependencias de test.
- `packages/web-admin/playwright.config.ts` (nuevo) y `packages/web-admin/e2e/dish-form-keyboard.spec.ts` (nuevo): test e2e y vídeo.

**Documentación aplicable:**

- `CLAUDE.md` → Arquitectura de los frontends: componentes standalone, signals, zoneless. En los tests hay que esperar con `fixture.whenStable()` porque no hay `zone.js`.
- `docs/arquitectura/arquitectura-frontend.md`: patrón Store. El formulario sigue llamando a `DishStore.create/update`.

## Tareas

> Cada tarea dura 5-10 min como máximo y sigue TDD: primero el test (red), luego el código mínimo (green) y, si hace falta, el refactor.

### Tarea 1: Configurar tests unitarios en web-admin

- [ ] Hecha

**Archivos:** `packages/web-admin/package.json` (modificar), `packages/web-admin/angular.json` (modificar), `packages/web-admin/src/app/features/dishes/pages/dish-form/dish-form.component.spec.ts` (crear)

Instalar las dependencias:

```bash
npm install -D vitest@^4 jsdom -w @resttek/web-admin
```

Añadir el target en `angular.json`, dentro de `projects.web-admin.architect`:

```json
"test": {
  "builder": "@angular/build:unit-test",
  "options": {
    "tsConfig": "tsconfig.spec.json",
    "runner": "vitest"
  }
}
```

Y en `package.json` de `web-admin`:

```json
"test": "ng test --watch=false"
```

**Red: test que falla**

```ts
// packages/web-admin/src/app/features/dishes/pages/dish-form/dish-form.component.spec.ts
import { signal } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import { ActivatedRoute, provideRouter } from '@angular/router'
import { DishFormComponent } from './dish-form.component'
import { DishStore } from '../../store/dish.store'
import { DishService } from '../../services/dish.service'
import { IngredientStore } from '../../../ingredients/store/ingredient.store'

const ingredients = signal([
  { id: 'ing-1', name: 'Tomate', unit: 'kg' },
  { id: 'ing-2', name: 'Queso', unit: 'g' }
])

async function setup() {
  const dishStore = { create: vi.fn().mockResolvedValue(undefined), update: vi.fn() }
  await TestBed.configureTestingModule({
    imports: [DishFormComponent],
    providers: [
      provideRouter([]),
      { provide: DishStore, useValue: dishStore },
      { provide: DishService, useValue: { getById: vi.fn() } },
      { provide: IngredientStore, useValue: { ingredients, loadByRestaurant: vi.fn() } },
      {
        provide: ActivatedRoute,
        useValue: {
          snapshot: { paramMap: new Map() },
          parent: { snapshot: { params: { restaurantId: 'rest-1' } } }
        }
      }
    ]
  }).compileComponents()

  const fixture = TestBed.createComponent(DishFormComponent)
  document.body.appendChild(fixture.nativeElement)
  await fixture.whenStable()
  return { fixture, el: fixture.nativeElement as HTMLElement, dishStore }
}

async function typeInto(fixture: { whenStable(): Promise<unknown> }, input: HTMLInputElement | HTMLTextAreaElement, value: string) {
  input.value = value
  input.dispatchEvent(new Event('input'))
  await fixture.whenStable()
}

async function choose(fixture: { whenStable(): Promise<unknown> }, select: HTMLSelectElement, index: number) {
  select.selectedIndex = index
  select.dispatchEvent(new Event('change'))
  await fixture.whenStable()
}

describe('DishFormComponent', () => {
  afterEach(() => document.body.innerHTML = '')

  it('se crea', async () => {
    const { fixture } = await setup()
    expect(fixture.componentInstance).toBeTruthy()
  })
})
```

Falla porque: no existe el target `test` (`npm test -w @resttek/web-admin` → "Missing script" / "Unknown target").

**Green: implementación mínima**

Los cambios de configuración de arriba. No se toca código de producción.

**Refactor:** añadir en el `package.json` raíz `"test:admin": "npm run test -w @resttek/web-admin"`.

**Verificación:** `npm run test:admin` → 1 test pasa.

---

### Tarea 2: Encabezado, enlace de volver y foco inicial

- [ ] Hecha

**Archivos:** `dish-form.component.spec.ts`, `dish-form.component.html`, `dish-form.component.ts` (modificar)

**Red: test que falla**

```ts
it('tiene un h1 con el título y recibe el foco al cargar', async () => {
  const { el } = await setup()
  const h1 = el.querySelector('h1')
  expect(h1?.textContent?.trim()).toBe('Nuevo plato')
  expect(document.activeElement).toBe(h1)
})

it('el enlace de volver tiene nombre accesible', async () => {
  const { el } = await setup()
  const back = el.querySelector('a.back-link')
  expect(back?.getAttribute('aria-label')).toBe('Volver al listado de platos')
})
```

Falla porque: el título es un `<div class="fake-title">` y el enlace no tiene `aria-label`.

**Green: implementación mínima**

```html
<!-- dish-form.component.html -->
<div class="header-back">
  <a [routerLink]="listUrl" class="back-link" aria-label="Volver al listado de platos">
    <lucide-icon name="chevron-left" [size]="18" aria-hidden="true"></lucide-icon>
  </a>
  <h1 #heading tabindex="-1" class="page-title">{{ pageTitle }}</h1>
</div>
```

```ts
// dish-form.component.ts
import { afterNextRender, Component, ElementRef, inject, OnInit, signal, viewChild } from '@angular/core'

// dentro de la clase
private readonly heading = viewChild<ElementRef<HTMLElement>>('heading')

constructor() {
  // Al entrar en la página el foco va al título: el siguiente Tab entra en el formulario
  afterNextRender(() => this.heading()?.nativeElement.focus())
}
```

```css
/* dish-form.component.css: sustituye a .fake-title */
.page-title {
  font-size: 22px;
  font-weight: 600;
  color: var(--text-primary);
  margin: 0;
}
```

**Refactor:** eliminar la regla `.fake-title` del CSS.

**Verificación:** `npm run test:admin` → 3 tests pasan.

---

### Tarea 3: Etiquetas asociadas a cada campo

- [ ] Hecha

**Archivos:** `dish-form.component.spec.ts`, `dish-form.component.html`, `dish-form.component.css` (modificar)

**Red: test que falla**

```ts
it.each([
  ['Nombre del plato', 'INPUT'],
  ['Precio (€)', 'INPUT'],
  ['Categoría', 'SELECT'],
  ['Disponible', 'SELECT'],
  ['Descripción (opcional)', 'TEXTAREA']
])('la etiqueta "%s" está asociada a su control', async (text, tag) => {
  const { el } = await setup()
  const label = [...el.querySelectorAll('label')].find(l => l.textContent?.trim().startsWith(text))
  expect(label).toBeTruthy()
  const control = el.querySelector(`#${label!.htmlFor}`)
  expect(control?.tagName).toBe(tag)
})

it('el nombre y el precio son obligatorios', async () => {
  const { el } = await setup()
  expect(el.querySelector('#dish-name')?.hasAttribute('required')).toBe(true)
  expect(el.querySelector('#dish-price')?.hasAttribute('required')).toBe(true)
})
```

Falla porque: no hay ningún `<label>` en la plantilla.

**Green: implementación mínima**

```html
<div class="form-group">
  <label for="dish-name">Nombre del plato <span aria-hidden="true">*</span></label>
  <input id="dish-name" type="text" class="form-control" [(ngModel)]="form.name" name="name"
         required autocomplete="off" placeholder="Ensalada César" />
</div>

<div class="form-group">
  <label for="dish-price">Precio (€) <span aria-hidden="true">*</span></label>
  <input id="dish-price" type="number" class="form-control" [(ngModel)]="form.price" name="price"
         required min="0.01" step="0.01" inputmode="decimal" />
</div>

<div class="form-group">
  <label for="dish-category">Categoría</label>
  <select id="dish-category" class="form-control" [(ngModel)]="form.category" name="category">
    @for (c of categories; track c) {
      <option [value]="c">{{ getCategoryLabel(c) }}</option>
    }
  </select>
</div>

<div class="form-group">
  <label for="dish-available">Disponible</label>
  <select id="dish-available" class="form-control" [(ngModel)]="form.available" name="available">
    <option [ngValue]="true">Sí</option>
    <option [ngValue]="false">No</option>
  </select>
</div>

<div class="form-group form-full">
  <label for="dish-description">Descripción (opcional)</label>
  <textarea id="dish-description" class="form-control" [(ngModel)]="form.description" name="description"
            rows="3" placeholder="Una deliciosa ensalada con..."></textarea>
</div>
```

Y antes del grid, una nota visible: `<p class="form-hint">Los campos marcados con * son obligatorios.</p>`

```css
.form-group label {
  font-size: 13px;
  font-weight: 500;
  color: var(--text-secondary);
}

.form-hint {
  font-size: 13px;
  color: var(--text-secondary);
  margin: 0 0 16px;
}
```

**Refactor:** eliminar `.fake-label` del CSS.

**Verificación:** `npm run test:admin` → todos pasan.

---

### Tarea 4: Formulario real con botones reales

- [ ] Hecha

**Archivos:** `dish-form.component.spec.ts`, `dish-form.component.html` (modificar)

**Red: test que falla**

```ts
it('Guardar es un botón submit y enviar el formulario crea el plato', async () => {
  const { fixture, el, dishStore } = await setup()
  await typeInto(fixture, el.querySelector<HTMLInputElement>('#dish-name')!, 'Gazpacho')
  await typeInto(fixture, el.querySelector<HTMLInputElement>('#dish-price')!, '8.5')

  const save = el.querySelector<HTMLButtonElement>('button[type="submit"]')
  expect(save?.textContent?.trim()).toBe('Guardar')

  el.querySelector('form')!.dispatchEvent(new Event('submit'))
  await fixture.whenStable()

  expect(dishStore.create).toHaveBeenCalledWith('rest-1', expect.objectContaining({ name: 'Gazpacho', price: 8.5 }))
})

it('Cancelar es un enlace al listado', async () => {
  const { el } = await setup()
  const cancel = [...el.querySelectorAll('a')].find(a => a.textContent?.trim() === 'Cancelar')
  expect(cancel?.getAttribute('href')).toBe('/restaurants/rest-1/dishes')
})
```

Falla porque: no hay `<form>`, y "Guardar" y "Cancelar" son `<div>`.

**Green: implementación mínima**

Envolver el contenido de `.form-card` en un formulario y sustituir las acciones:

```html
<form class="card form-card" (ngSubmit)="onSubmit()" novalidate>
  <!-- ...campos de la tarea 3 y sección de ingredientes... -->

  <div class="form-actions">
    <a class="btn btn-secondary" [routerLink]="listUrl">Cancelar</a>
    <button type="submit" class="btn btn-primary" [disabled]="loading()">
      @if (loading()) { Guardando... } @else { Guardar }
    </button>
  </div>
</form>
```

`novalidate` desactiva los globos nativos del navegador, que no se pueden estilar ni anunciar de forma coherente. La validación la hace el componente (tareas 5-7).

**Refactor:** no aplica.

**Verificación:** `npm run test:admin` → todos pasan.

---

### Tarea 5: Error accesible si falta el nombre

- [ ] Hecha

**Archivos:** `dish-form.component.spec.ts`, `dish-form.component.ts`, `dish-form.component.html`, `dish-form.component.css` (modificar)

**Red: test que falla**

```ts
it('sin nombre muestra el error asociado al campo y no guarda', async () => {
  const { fixture, el, dishStore } = await setup()
  await typeInto(fixture, el.querySelector<HTMLInputElement>('#dish-price')!, '8.5')

  el.querySelector('form')!.dispatchEvent(new Event('submit'))
  await fixture.whenStable()

  const name = el.querySelector('#dish-name')!
  expect(name.getAttribute('aria-invalid')).toBe('true')
  expect(name.getAttribute('aria-describedby')).toBe('dish-name-error')
  expect(el.querySelector('#dish-name-error')?.textContent?.trim()).toBe('Escribe el nombre del plato.')
  expect(dishStore.create).not.toHaveBeenCalled()
})

it('no muestra errores antes de intentar guardar', async () => {
  const { el } = await setup()
  expect(el.querySelector('#dish-name-error')).toBeNull()
  expect(el.querySelector('#dish-name')?.getAttribute('aria-invalid')).toBeNull()
})
```

Falla porque: no existe validación en cliente.

**Green: implementación mínima**

```ts
// dish-form.component.ts
readonly submitted = signal(false)

get nameError(): string | null {
  return this.form.name.trim() ? null : 'Escribe el nombre del plato.'
}

get hasErrors(): boolean {
  return this.nameError !== null
}

async onSubmit(): Promise<void> {
  this.submitted.set(true)
  if (this.hasErrors) return
  // ...resto del método actual sin cambios
}
```

```html
<input id="dish-name" ...
       [attr.aria-invalid]="submitted() && nameError ? 'true' : null"
       [attr.aria-describedby]="submitted() && nameError ? 'dish-name-error' : null" />
@if (submitted() && nameError) {
  <p id="dish-name-error" class="field-error">{{ nameError }}</p>
}
```

```css
.field-error {
  margin: 4px 0 0;
  font-size: 13px;
  color: #fca5a5; /* rojo claro: contraste ≥ 4.5:1 sobre --bg-card */
}

.form-control[aria-invalid='true'] {
  border-color: var(--red);
}
```

**Refactor:** no aplica.

**Verificación:** `npm run test:admin` → todos pasan.

---

### Tarea 6: Error accesible si el precio no es válido

- [ ] Hecha

**Archivos:** `dish-form.component.spec.ts`, `dish-form.component.ts`, `dish-form.component.html` (modificar)

**Red: test que falla**

```ts
it.each(['0', '-3', ''])('con precio "%s" muestra el error del precio y no guarda', async (price) => {
  const { fixture, el, dishStore } = await setup()
  await typeInto(fixture, el.querySelector<HTMLInputElement>('#dish-name')!, 'Gazpacho')
  await typeInto(fixture, el.querySelector<HTMLInputElement>('#dish-price')!, price)

  el.querySelector('form')!.dispatchEvent(new Event('submit'))
  await fixture.whenStable()

  const input = el.querySelector('#dish-price')!
  expect(input.getAttribute('aria-invalid')).toBe('true')
  expect(input.getAttribute('aria-describedby')).toBe('dish-price-error')
  expect(el.querySelector('#dish-price-error')?.textContent?.trim()).toBe('El precio debe ser mayor que 0. Por ejemplo: 12.50')
  expect(dishStore.create).not.toHaveBeenCalled()
})
```

Falla porque: solo se valida el nombre.

**Green: implementación mínima**

```ts
get priceError(): string | null {
  const price = Number(this.form.price)
  return this.form.price !== null && Number.isFinite(price) && price > 0
    ? null
    : 'El precio debe ser mayor que 0. Por ejemplo: 12.50'
}

get hasErrors(): boolean {
  return this.nameError !== null || this.priceError !== null
}
```

```html
<input id="dish-price" ...
       [attr.aria-invalid]="submitted() && priceError ? 'true' : null"
       [attr.aria-describedby]="submitted() && priceError ? 'dish-price-error' : null" />
@if (submitted() && priceError) {
  <p id="dish-price-error" class="field-error">{{ priceError }}</p>
}
```

**Refactor:** no aplica.

**Verificación:** `npm run test:admin` → todos pasan.

---

### Tarea 7: Foco al primer error y avisos con role="alert"

- [ ] Hecha

**Archivos:** `dish-form.component.spec.ts`, `dish-form.component.ts`, `dish-form.component.html` (modificar)

**Red: test que falla**

```ts
it('al guardar con errores el foco va al primer campo inválido', async () => {
  const { fixture, el } = await setup()
  el.querySelector('form')!.dispatchEvent(new Event('submit'))
  await fixture.whenStable()
  expect(document.activeElement?.id).toBe('dish-name')
})

it('si solo falla el precio el foco va al precio', async () => {
  const { fixture, el } = await setup()
  await typeInto(fixture, el.querySelector<HTMLInputElement>('#dish-name')!, 'Gazpacho')
  el.querySelector('form')!.dispatchEvent(new Event('submit'))
  await fixture.whenStable()
  expect(document.activeElement?.id).toBe('dish-price')
})

it('el error de la API se anuncia con role="alert"', async () => {
  const { fixture, el, dishStore } = await setup()
  dishStore.create.mockRejectedValue({ error: { message: 'Price must be a positive number' } })
  await typeInto(fixture, el.querySelector<HTMLInputElement>('#dish-name')!, 'Gazpacho')
  await typeInto(fixture, el.querySelector<HTMLInputElement>('#dish-price')!, '8.5')
  el.querySelector('form')!.dispatchEvent(new Event('submit'))
  await fixture.whenStable()
  expect(el.querySelector('[role="alert"]')?.textContent).toContain('Price must be a positive number')
})
```

Falla porque: el foco no se mueve y `.alert-error` no tiene `role`.

**Green: implementación mínima**

```ts
private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)

async onSubmit(): Promise<void> {
  this.submitted.set(true)
  if (this.hasErrors) {
    this.focusFirstInvalid()
    return
  }
  // ...resto sin cambios
}

private focusFirstInvalid(): void {
  const id = this.nameError ? 'dish-name' : 'dish-price'
  this.host.nativeElement.querySelector<HTMLElement>(`#${id}`)?.focus()
}
```

```html
@if (error()) {
  <div class="alert-error" role="alert">{{ error() }}</div>
}
```

**Refactor:** no aplica.

**Verificación:** `npm run test:admin` → todos pasan.

---

### Tarea 8: Añadir ingredientes con teclado

- [ ] Hecha

**Archivos:** `dish-form.component.spec.ts`, `dish-form.component.ts`, `dish-form.component.html`, `dish-form.component.css` (modificar)

**Red: test que falla**

```ts
it('la sección de ingredientes es un fieldset con controles etiquetados', async () => {
  const { el } = await setup()
  const fieldset = el.querySelector('fieldset')!
  expect(fieldset.querySelector('legend')?.textContent?.trim()).toBe('Ingredientes del plato')
  expect(el.querySelector('label[for="new-ingredient"]')?.textContent?.trim()).toBe('Ingrediente')
  expect(el.querySelector('label[for="new-ingredient-qty"]')?.textContent?.trim()).toBe('Cantidad')
})

it('el botón Añadir es un botón que no envía el formulario, añade y anuncia el ingrediente', async () => {
  const { fixture, el, dishStore } = await setup()
  await choose(fixture, el.querySelector<HTMLSelectElement>('#new-ingredient')!, 1)

  const add = el.querySelector<HTMLButtonElement>('button[aria-label="Añadir ingrediente"]')!
  expect(add.type).toBe('button')
  add.click()
  await fixture.whenStable()

  expect(el.querySelector('.ingredient-chips')?.textContent).toContain('Tomate (kg)')
  expect(el.querySelector('[role="status"]')?.textContent?.trim()).toBe('Tomate (kg) añadido.')
  expect(document.activeElement?.id).toBe('new-ingredient')
  expect(dishStore.create).not.toHaveBeenCalled()
})
```

Falla porque: no hay `fieldset` ni etiquetas, y "Añadir" es un `<div>`.

**Green: implementación mínima**

```html
<fieldset class="ingredients-section">
  <legend class="section-title">Ingredientes del plato</legend>

  <!-- lista de chips: tarea 9 -->

  <div class="add-ingredient-row">
    <div class="form-group grow">
      <label for="new-ingredient">Ingrediente</label>
      <select #ingredientSelect id="new-ingredient" class="form-control" [(ngModel)]="newIngredientId" name="newIngredientId">
        <option value="">Seleccionar ingrediente</option>
        @for (i of ingredientStore.ingredients(); track i.id) {
          <option [value]="i.id">{{ i.name }} ({{ i.unit }})</option>
        }
      </select>
    </div>
    <div class="form-group">
      <label for="new-ingredient-qty">Cantidad</label>
      <input id="new-ingredient-qty" type="number" class="form-control qty-input" min="1"
             [(ngModel)]="newIngredientQty" name="newIngredientQty" />
    </div>
    <button type="button" class="btn btn-secondary btn-sm" aria-label="Añadir ingrediente" (click)="addIngredient()">
      <lucide-icon name="plus" [size]="14" aria-hidden="true"></lucide-icon>
    </button>
  </div>

  <p class="sr-only" role="status">{{ statusMessage() }}</p>
</fieldset>
```

```ts
private readonly ingredientSelect = viewChild<ElementRef<HTMLSelectElement>>('ingredientSelect')
readonly statusMessage = signal('')

addIngredient(): void {
  if (!this.newIngredientId || this.newIngredientQty <= 0) return
  const exists = this.form.ingredients.find(i => i.ingredientId === this.newIngredientId)
  if (exists) return

  const id = this.newIngredientId
  this.form.ingredients = [...this.form.ingredients, { ingredientId: id, quantity: this.newIngredientQty }]
  this.newIngredientId = ''
  this.newIngredientQty = 1
  this.statusMessage.set(`${this.getIngredientName(id)} añadido.`)
  this.ingredientSelect()?.nativeElement.focus()
}
```

```css
fieldset.ingredients-section {
  border: none;
  border-top: 1px solid var(--border-color);
  margin: 24px 0 0;
  padding: 20px 0 0;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 14px;
  padding: 0;
}

.grow { flex: 1; }

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
```

**Refactor:** eliminar `.fake-subtitle` y `.ingredients-section h3` del CSS.

**Verificación:** `npm run test:admin` → todos pasan.

---

### Tarea 9: Eliminar ingredientes con teclado sin perder el foco

- [ ] Hecha

**Archivos:** `dish-form.component.spec.ts`, `dish-form.component.ts`, `dish-form.component.html` (modificar)

**Red: test que falla**

```ts
it('cada ingrediente tiene un botón Eliminar con nombre propio y al pulsarlo el foco vuelve al selector', async () => {
  const { fixture, el } = await setup()
  await choose(fixture, el.querySelector<HTMLSelectElement>('#new-ingredient')!, 1)
  el.querySelector<HTMLButtonElement>('button[aria-label="Añadir ingrediente"]')!.click()
  await fixture.whenStable()

  const remove = el.querySelector<HTMLButtonElement>('ul.ingredient-chips button[aria-label="Eliminar Tomate (kg)"]')!
  expect(remove.type).toBe('button')
  remove.click()
  await fixture.whenStable()

  expect(el.querySelector('ul.ingredient-chips')).toBeNull()
  expect(el.querySelector('[role="status"]')?.textContent?.trim()).toBe('Tomate (kg) eliminado.')
  expect(document.activeElement?.id).toBe('new-ingredient')
})
```

Falla porque: los chips son `<div>`, y el botón de eliminar es un `<div>` sin nombre.

**Green: implementación mínima**

```html
@if (form.ingredients.length > 0) {
  <ul class="ingredient-chips">
    @for (ing of form.ingredients; track ing.ingredientId) {
      <li class="ingredient-chip">
        <span>{{ getIngredientName(ing.ingredientId) }} — {{ ing.quantity }}</span>
        <button type="button" class="chip-remove"
                [attr.aria-label]="'Eliminar ' + getIngredientName(ing.ingredientId)"
                (click)="removeIngredient(ing.ingredientId)">
          <lucide-icon name="trash-2" [size]="12" aria-hidden="true"></lucide-icon>
        </button>
      </li>
    }
  </ul>
}
```

```ts
removeIngredient(ingredientId: string): void {
  this.form.ingredients = this.form.ingredients.filter(i => i.ingredientId !== ingredientId)
  this.statusMessage.set(`${this.getIngredientName(ingredientId)} eliminado.`)
  // El botón pulsado desaparece: llevamos el foco a un sitio predecible
  this.ingredientSelect()?.nativeElement.focus()
}
```

```css
ul.ingredient-chips {
  list-style: none;
  padding: 0;
}
```

**Refactor:** no aplica.

**Verificación:** `npm run test:admin` → todos pasan.

---

### Tarea 10: Configurar Playwright con grabación de vídeo

- [ ] Hecha

**Archivos:** `packages/web-admin/package.json` (modificar), `packages/web-admin/playwright.config.ts` (crear), `packages/web-admin/e2e/dish-form-keyboard.spec.ts` (crear)

```bash
npm install -D @playwright/test -w @resttek/web-admin
npx playwright install chromium
```

```ts
// packages/web-admin/playwright.config.ts
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 120_000,
  use: {
    baseURL: 'http://localhost:4200',
    browserName: 'chromium',
    viewport: { width: 1280, height: 800 },
    video: { mode: 'on', size: { width: 1280, height: 800 } },
    launchOptions: { slowMo: 150 }
  }
})
```

Script en `package.json` de `web-admin`: `"e2e": "playwright test"`.

**Red: test que falla**

```ts
// packages/web-admin/e2e/dish-form-keyboard.spec.ts
import { test, expect, type Page } from '@playwright/test'

const RESTAURANT_ID = 'rest-1'

async function login_as_admin(page: Page) {
  const res = await page.request.post('/api/v1/auth/login', {
    data: { email: 'admin@resttek.com', password: 'admin@resttek.com' }
  })
  const { token, employee } = await res.json()
  await page.addInitScript(([t, u]) => {
    localStorage.setItem('auth_token', t)
    localStorage.setItem('auth_user', u)
  }, [token, JSON.stringify(employee)])
}

test('al abrir el formulario el foco está en el título', async ({ page }) => {
  await login_as_admin(page)
  await page.goto(`/restaurants/${RESTAURANT_ID}/dishes/new`)
  await expect(page.getByRole('heading', { level: 1, name: 'Nuevo plato' })).toBeFocused()
})
```

Falla porque: sin las tareas 1-9 no hay `h1`. Si ya están hechas, este test pasa a la primera: sirve para comprobar que la configuración, el login y la grabación funcionan.

**Green: implementación mínima**

La configuración de arriba. Requisito: API, seed y web-admin arrancados (`npm run seed`, `npm run dev:api`, `npm run dev:admin`).

**Refactor:** añadir `test-results/`, `playwright-report/` y `e2e/videos/` al `.gitignore` de `web-admin`.

**Verificación:** `npm run e2e -w @resttek/web-admin` → 1 test pasa y aparece un `.webm` en `packages/web-admin/test-results/`.

---

### Tarea 11: Foco visible en todos los controles

- [ ] Hecha

**Archivos:** `e2e/dish-form-keyboard.spec.ts`, `dish-form.component.css` (modificar)

**Red: test que falla**

```ts
test('todos los controles del formulario muestran un foco visible', async ({ page }) => {
  await login_as_admin(page)
  await page.goto(`/restaurants/${RESTAURANT_ID}/dishes/new`)

  // Añadimos un ingrediente para que exista un botón "Eliminar"
  await page.getByLabel('Ingrediente', { exact: true }).selectOption({ index: 1 })
  await page.getByRole('button', { name: 'Añadir ingrediente' }).click()

  const controls = [
    page.getByRole('link', { name: 'Volver al listado de platos' }),
    page.getByLabel('Nombre del plato'),
    page.getByRole('button', { name: /^Eliminar / }),
    page.getByRole('button', { name: 'Añadir ingrediente' }),
    page.getByRole('link', { name: 'Cancelar' }),
    page.getByRole('button', { name: 'Guardar' })
  ]

  for (const control of controls) {
    await control.focus()
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Tab') // fuerza :focus-visible, como al navegar con teclado
    await expect(control).toBeFocused()
    await expect(control).toHaveCSS('outline-style', 'solid')
    await expect(control).toHaveCSS('outline-width', '2px')
  }
})
```

Falla porque: los estilos globales ponen `outline: none` en `button` y en `.form-control:focus`.

**Green: implementación mínima**

```css
/* dish-form.component.css */
.back-link:focus-visible,
.form-control:focus-visible,
.btn:focus-visible,
.chip-remove:focus-visible {
  outline: 2px solid var(--border-focus); /* #4ade80: contraste ≥ 3:1 con el fondo (WCAG 1.4.11 y 2.4.7) */
  outline-offset: 2px;
}
```

**Refactor:** no aplica.

**Verificación:** `npm run e2e -w @resttek/web-admin` → pasa.

---

### Tarea 12: Vídeo del recorrido completo solo con teclado

- [ ] Hecha

**Archivos:** `e2e/dish-form-keyboard.spec.ts` (modificar)

**Red: test que falla**

```ts
const PAUSE_MS = 700
const pause = (page: Page) => page.waitForTimeout(PAUSE_MS)

async function press(page: Page, key: string, times = 1) {
  for (let i = 0; i < times; i++) {
    await page.keyboard.press(key)
    await pause(page)
  }
}

async function type_text(page: Page, text: string) {
  await page.keyboard.type(text, { delay: 80 })
  await pause(page)
}

test('crear un plato solo con el teclado (vídeo)', async ({ page }) => {
  const dishName = `Gazpacho e2e ${Date.now()}`
  await login_as_admin(page)
  await page.goto(`/restaurants/${RESTAURANT_ID}/dishes/new`)

  const name = page.getByLabel('Nombre del plato')
  const price = page.getByLabel('Precio (€)')
  const ingredient = page.getByLabel('Ingrediente', { exact: true })
  const save = page.getByRole('button', { name: 'Guardar' })

  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  await pause(page)

  // 1. Orden de tabulación: volver → nombre → precio → categoría → disponible → descripción
  await press(page, 'Tab')
  await expect(page.getByRole('link', { name: 'Volver al listado de platos' })).toBeFocused()
  await press(page, 'Tab')
  await expect(name).toBeFocused()
  await press(page, 'Tab')
  await expect(price).toBeFocused()
  await press(page, 'Tab')
  await expect(page.getByLabel('Categoría')).toBeFocused()
  await press(page, 'Tab')
  await expect(page.getByLabel('Disponible')).toBeFocused()
  await press(page, 'Tab')
  await expect(page.getByLabel('Descripción (opcional)')).toBeFocused()

  // 2. Guardar con datos incorrectos (nombre vacío, precio 0) → errores
  await press(page, 'Tab') // ingrediente
  await press(page, 'Tab') // cantidad
  await press(page, 'Tab') // añadir
  await press(page, 'Tab')
  await expect(page.getByRole('link', { name: 'Cancelar' })).toBeFocused()
  await press(page, 'Tab')
  await expect(save).toBeFocused()
  await press(page, 'Enter')

  await expect(page.getByText('Escribe el nombre del plato.')).toBeVisible()
  await expect(page.getByText('El precio debe ser mayor que 0. Por ejemplo: 12.50')).toBeVisible()
  await expect(name).toBeFocused()
  await expect(name).toHaveAttribute('aria-invalid', 'true')
  await pause(page)

  // 3. Añadir un ingrediente
  await press(page, 'Tab', 5) // precio, categoría, disponible, descripción, ingrediente
  await expect(ingredient).toBeFocused()
  await press(page, 'ArrowDown')
  await press(page, 'Tab') // cantidad
  await press(page, 'Control+A')
  await type_text(page, '2')
  await press(page, 'Tab')
  await expect(page.getByRole('button', { name: 'Añadir ingrediente' })).toBeFocused()
  await press(page, 'Enter')
  const removeBtn = page.getByRole('button', { name: /^Eliminar / })
  await expect(removeBtn).toBeVisible()
  await expect(ingredient).toBeFocused()

  // 4. Eliminarlo
  await press(page, 'Shift+Tab')
  await expect(removeBtn).toBeFocused()
  await press(page, 'Enter')
  await expect(removeBtn).toHaveCount(0)
  await expect(ingredient).toBeFocused()

  // 5. Rellenar con datos correctos y guardar
  await press(page, 'Shift+Tab', 5) // descripción, disponible, categoría, precio, nombre
  await expect(name).toBeFocused()
  await type_text(page, dishName)
  await press(page, 'Tab')
  await press(page, 'Control+A')
  await type_text(page, '8.50')
  await press(page, 'Tab') // categoría
  await press(page, 'ArrowUp') // principal → entrante
  await press(page, 'Tab', 2) // disponible, descripción
  await type_text(page, 'Sopa fría de tomate')
  await press(page, 'Tab', 5) // ingrediente, cantidad, añadir, cancelar, guardar
  await expect(save).toBeFocused()
  await press(page, 'Enter')

  await expect(page).toHaveURL(new RegExp(`/restaurants/${RESTAURANT_ID}/dishes$`))
  await expect(page.getByText(dishName)).toBeVisible()
  await pause(page)

  // Guardar el vídeo con un nombre fijo
  await page.close()
  await page.video()!.saveAs('e2e/videos/formulario-platos-teclado.webm')
})
```

Falla porque: hasta este punto no existe el test del recorrido. Si alguna pieza de las tareas 2-11 no está bien, falla en la aserción `toBeFocused` o `toBeVisible` correspondiente.

**Green: implementación mínima**

No requiere código de producción nuevo. Si falla, se corrige el componente, no el test. La excepción es el orden de tabulación, que puede variar si cambia el DOM; en ese caso se ajusta el número de pulsaciones y se documenta en el plan.

**Refactor:** extraer `login_as_admin`, `pause`, `press` y `type_text` a `e2e/helpers.ts`.

**Verificación:** `npm run e2e -w @resttek/web-admin` → 3 tests pasan y existe `packages/web-admin/e2e/videos/formulario-platos-teclado.webm`.

## Criterios de aceptación

- [ ] Dado el formulario de nuevo plato, cuando se navega con Tab, entonces el orden es: volver → nombre → precio → categoría → disponible → descripción → (eliminar ingrediente…) → ingrediente → cantidad → añadir → cancelar → guardar. Lo comprueba el test e2e de la tarea 12.
- [ ] Todos los controles interactivos son elementos nativos (`a`, `button`, `input`, `select`, `textarea`) con nombre accesible. No queda ningún `div (click)` en `dish-form.component.html` (`grep -c '<div[^>]*(click)' dish-form.component.html` → `0`).
- [ ] Cada control enfocado con teclado muestra un contorno sólido de 2px. Lo comprueba el test e2e de la tarea 11.
- [ ] Al guardar con datos incorrectos aparecen los mensajes "Escribe el nombre del plato." y "El precio debe ser mayor que 0. Por ejemplo: 12.50", asociados por `aria-describedby`, con `aria-invalid="true"`, y el foco va al primer campo con error.
- [ ] Al añadir o eliminar un ingrediente el cambio se anuncia en una región `role="status"` y el foco queda en el selector de ingredientes.
- [ ] Existe el vídeo `packages/web-admin/e2e/videos/formulario-platos-teclado.webm`, en el que se ve, con pausas entre acciones y sin usar el ratón: guardar con errores, añadir un ingrediente, eliminarlo, rellenar datos correctos y guardar el plato.
- [ ] `npm run test:admin` pasa (tests unitarios del formulario).
- [ ] `npm run e2e -w @resttek/web-admin` pasa, con API, seed y web-admin arrancados.
- [ ] `npm test` (API) sigue pasando.
- [ ] El código sigue las convenciones de `CLAUDE.md`: standalone, signals, zoneless y patrón Store.

## Decisiones tomadas

| # | Decisión | Motivo | Alternativa descartada |
|---|---|---|---|
| 1 | Validación en cliente con getters y `submitted` (signal), mostrando errores solo tras intentar guardar | Es el cambio mínimo sobre el formulario actual con `ngModel`, y evita errores prematuros mientras se escribe | Migrar a Reactive Forms: más cambios y otro patrón distinto al resto de formularios de `web-admin` |
| 2 | `novalidate` en el `<form>` | Los globos nativos del navegador no son consistentes ni personalizables, y ya se muestran errores propios accesibles | Usar la validación nativa con `required` |
| 3 | Foco inicial en el `h1` (`tabindex="-1"`) al entrar en la página | Tras la navegación SPA el foco queda en el enlace pulsado del menú. Llevarlo al título orienta al lector de pantalla, y el siguiente Tab entra en el formulario (2.4.3) | Autofocus en el campo nombre: se salta el contexto de la página |
| 4 | Tras añadir o eliminar un ingrediente, el foco va al selector de ingredientes y se anuncia en `role="status"` | El botón Eliminar desaparece; sin esto el foco se pierde en `body` (2.4.3, 4.1.3) | Llevar el foco al chip anterior o siguiente: más complejo y sin ventaja clara |
| 5 | Estilos de foco y de error en el CSS del componente, no en los globales | Se limita el alcance a la pantalla pedida, sin cambiar otras pantallas | Quitar `outline: none` de `styles.css` y `base.css` (ver duda 2) |
| 6 | Tests unitarios con el builder `@angular/build:unit-test` + Vitest + jsdom | Es el runner por defecto de Angular 21, `tsconfig.spec.json` ya lo esperaba, y la API también usa Vitest | Karma/Jasmine: obsoleto en Angular 21 |
| 7 | Login en el e2e vía API, inyectando el token en `localStorage` | El vídeo se centra en el formulario; el login no forma parte de la issue | Hacer login por la UI: alarga el vídeo |
| 8 | El vídeo se guarda con nombre fijo en `e2e/videos/` usando `page.video().saveAs()` | Playwright genera vídeos con nombres aleatorios en `test-results/`; un nombre fijo facilita revisarlo | Dejarlo solo en `test-results/` |
| 9 | El nombre del plato del e2e lleva `Date.now()` | El test crea datos reales en la base de datos de desarrollo y puede ejecutarse varias veces | Borrar el plato al final: añade pasos que no aportan al vídeo |

## Dudas abiertas

| # | Pregunta | Opción provisional en el plan |
|---|---|---|
| 1 | El proyecto no es un repositorio Git, así que no hay rama `development` ni se pueden hacer commits por tarea. ¿Inicializamos Git antes de implementar? | Se indica la rama, pero la implementación se hará sin commits si sigue sin haber repositorio |
| 2 | ¿Quitamos también el `outline: none` de `button` y `.form-control:focus` en los estilos globales (`styles.css` de web-admin y `base.css` de web-shared)? Arreglaría el foco visible en toda la aplicación | No: solo se corrige en el formulario de platos, para respetar el alcance |
| 3 | Para AA también hay que revisar el contraste: el texto `--text-muted` (#5c6378 sobre #1a1e2b, ≈2.9:1) de los placeholders no llega a 4.5:1. ¿Lo incluimos? | Fuera de alcance: la issue se centra en el teclado. Los mensajes de error nuevos sí usan un color con contraste suficiente |
| 4 | ¿Añadimos un análisis automático con `@axe-core/playwright` (etiquetas `wcag2a`, `wcag2aa`, `wcag22aa`) como criterio extra? | No incluido; si se añade, probablemente falle por la duda 3 |
| 5 | Angular 21 pide Vitest 4, y la API usa Vitest 3.2.4. ¿Es aceptable tener dos versiones en el monorepo? | Sí: se instala `vitest@^4` solo en `web-admin`, y npm workspaces lo anida sin afectar a la API |
| 6 | `npx playwright install chromium` descarga el navegador de internet y puede necesitar librerías del sistema en RHEL 9. ¿Hay restricciones de red o permisos en el equipo del curso? | Se asume que hay conexión y que se puede instalar |
| 7 | La duración de las pausas del vídeo (700 ms entre acciones y 80 ms por tecla al escribir), ¿te parece bien? | 700 ms / 80 ms |
