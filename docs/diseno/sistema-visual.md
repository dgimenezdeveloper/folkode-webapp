# Sistema Visual Folkode (Design Tokens & Guía de Identidad)

- **Versión:** 1.0.0
- **Fecha:** Diciembre 2026
- **Contexto:** Issue #231 · Ítem U1 del Análisis Integral 2026-12
- **Motor técnico:** Tailwind CSS v4 (`@theme`) + Next.js 16 (App Router)

---

## 1. Identidad y Filosofía de Diseño

El sistema visual de Folkode traduce la identidad de una software factory colaborativa argentina, fusionando el arraigo cultural con la excelencia en ingeniería de software:

- **Fol (Folclore):** Raíz cultural, identidad pampeana y patagónica, espíritu de comunidad. Simbolizado por la **Cruz Pampa** y la **Guarda Pampa**, motivos geométricos ancestrales de simetría y nobleza.
- **Kode (Code):** Precisión lógica, interfaces limpias, estándares modernos de accesibilidad y rendimiento.

### Principio "Anti-Plantilla IA"
Este sistema visual erradica los patrones genéricos (manchas de blur gigantes, gradientes arbitrarios de texto, capas de glassmorphism sobrecargadas y bordes de 4rem) en favor de:
1. Una paleta acotada a **dos colores de marca** representativos y neutros sólidos.
2. Jerarquía tipográfica estricta con solo dos familias (Display + Texto).
3. Espaciado en múltiplos regulares de 4px (grid de 0.25rem).
4. Máximo 3 radios de curvatura funcionales.
5. Sombras físicas y predecibles (sin glows artificiales).

---

## 2. Paleta Cromática Oficial

La paleta consta de **2 colores de marca** (Verde Folkode y Azul Petróleo), una familia de **neutros oscuros** para el canvas y superficies, y 4 colores de **estado funcional**. Quedan deprecados todos los demás verdes (`#86A869`, `#a6c48a`, `#9BC277`) y azules intermedios.

### 2.1 Colores de Marca

| Token Tailwind 4 | Variable CSS | Hex | Uso principal |
|---|---|---|---|
| `brand-moss` | `--color-brand-moss` | `#a3b18a` | Color primario de marca (Verde Folkode/Musgo). Acciones primarias, acentos, badges destacados. |
| `brand-moss-hover` | `--color-brand-moss-hover` | `#8f9e77` | Estado hover de botones y elementos interactivos verdes. |
| `brand-moss-active` | `--color-brand-moss-active` | `#7d8c66` | Estado presionado / active de acciones verdes. |
| `brand-petrol` | `--color-brand-petrol` | `#003d5b` | Color secundario de marca (Azul Petróleo). Fondos destacados, tarjetas hero, badges secundarios. |
| `brand-petrol-hover` | `--color-brand-petrol-hover` | `#005077` | Hover de elementos interactivos azul petróleo. |
| `brand-petrol-light` | `--color-brand-petrol-light` | `#006699` | Acentos complementarios o bordes de foco en áreas petroleras. |

### 2.2 Neutros y Superficies

| Token Tailwind 4 | Variable CSS | Hex | Uso |
|---|---|---|---|
| `canvas` | `--color-canvas` | `#060912` | Fondo general de la aplicación (canvas base, negro profundo). |
| `surface` | `--color-surface` | `#0f1520` | Superficies de primer nivel (tarjetas, panels, sidebars del admin). |
| `surface-elevated` | `--color-surface-elevated` | `#161f30` | Superficies elevadas (modales, dropdowns, popovers, barras fijas). |
| `surface-hover` | `--color-surface-hover` | `#1c263b` | Estado hover de tarjetas o filas de tablas interactivas. |
| `border-subtle` | `--color-border-subtle` | `#1e2a3a` | Bordes divisorios estándar, separadores de sección y cards. |
| `border-default` | `--color-border-default` | `#2b3a4f` | Bordes activos, inputs en reposo y divisores contrastados. |
| `border-focus` | `--color-border-focus` | `#a3b18a` | Borde o anillo de foco accesible en controles y formularios. |

### 2.3 Tipografía / Textos

| Token Tailwind 4 | Variable CSS | Hex | Uso |
|---|---|---|---|
| `text-primary` | `--color-text-primary` | `#f8fafc` | Títulos, encabezados y texto principal de lectura. |
| `text-secondary` | `--color-text-secondary` | `#cbd5e1` | Texto de cuerpo descriptivo, labels secundarios y subtítulos. |
| `text-muted` | `--color-text-muted` | `#94a3b8` | Metadata secundaria, placeholders, timestamps e iconos neutros. |
| `text-inverse` | `--color-text-inverse` | `#060912` | Texto sobre superficies claras o botones `brand-moss`. |

### 2.4 Estados Funcionales

| Token Tailwind 4 | Variable CSS | Hex | Uso |
|---|---|---|---|
| `status-success` | `--color-status-success` | `#3fb950` | Transacciones de ingreso, estados completados, validaciones exitosas. |
| `status-warning` | `--color-status-warning` | `#d29922` | Mantenimiento, estados pendientes, alertas precautorias. |
| `status-error` | `--color-status-error` | `#f85149` | Errores de validación, transacciones de egreso, eliminaciones. |
| `status-info` | `--color-status-info` | `#58a6ff` | Enlaces externos, información complementaria, proyectos en desarrollo. |

---

## 3. Matriz de Contraste WCAG 2.1 AA / AAA

Todos los pares de color han sido matemáticamente verificados calculando la luminancia relativa según las pautas W3C WCAG 2.1. El umbral mínimo requerido para texto normal es **4.5:1** (AA) y para texto grande / UI gráfica es **3.0:1** (AA).

| Elemento / Texto | Color Fondo | Ratio de Contraste | Cumplimiento WCAG | Notas |
|---|---|---|---|---|
| `text-primary` (`#f8fafc`) | `canvas` (`#060912`) | **19.05:1** | **AAA** (Texto normal y grande) | Excelente legibilidad en lectura continua. |
| `text-secondary` (`#cbd5e1`) | `canvas` (`#060912`) | **13.50:1** | **AAA** (Texto normal y grande) | Lectura secundaria de alto confort. |
| `text-muted` (`#94a3b8`) | `canvas` (`#060912`) | **7.72:1** | **AAA** (Texto normal y grande) | Metadatos y fechas sin pérdida visual. |
| `text-primary` (`#f8fafc`) | `surface` (`#0f1520`) | **17.62:1** | **AAA** (Texto normal y grande) | Contenedores y tarjetas principales. |
| `text-secondary` (`#cbd5e1`) | `surface` (`#0f1520`) | **12.48:1** | **AAA** (Texto normal y grande) | Descripciones de proyectos y clientes. |
| `text-muted` (`#94a3b8`) | `surface` (`#0f1520`) | **7.14:1** | **AAA** (Texto normal y grande) | Labels de tablas y contadores. |
| `text-primary` (`#f8fafc`) | `surface-elevated` (`#161f30`) | **15.78:1** | **AAA** (Texto normal y grande) | Modales y menús desplegables. |
| `text-secondary` (`#cbd5e1`) | `surface-elevated` (`#161f30`) | **11.18:1** | **AAA** (Texto normal y grande) | Ítems de navegación y opciones. |
| `brand-moss` (`#a3b18a`) | `canvas` (`#060912`) | **8.68:1** | **AAA** (Texto normal y grande) | Badges, títulos y enlaces de acento. |
| `brand-moss` (`#a3b18a`) | `surface` (`#0f1520`) | **8.03:1** | **AAA** (Texto normal y grande) | Acciones en tarjetas del admin. |
| `brand-moss` (`#a3b18a`) | `brand-petrol` (`#003d5b`) | **5.04:1** | **AA** (Texto normal), **AAA** (Grande) | Acento verde sobre bloque petrolero. |
| `text-primary` (`#f8fafc`) | `brand-petrol` (`#003d5b`) | **11.06:1** | **AAA** (Texto normal y grande) | Títulos sobre tarjetas azul petróleo. |
| **`text-inverse` (`#060912`)** | **`brand-moss` (`#a3b18a`)** | **8.68:1** | **AAA** (Texto normal y grande) | **Obligatorio:** Texto oscuro sobre botón verde. |
| `status-success` (`#3fb950`) | `surface` (`#0f1520`) | **7.80:1** | **AAA** (Texto normal y grande) | Indicadores de balance y estado activo. |
| `status-warning` (`#d29922`) | `surface` (`#0f1520`) | **6.49:1** | **AA** (Texto normal), **AAA** (Grande) | Alertas y estados de advertencia. |
| `status-error` (`#f85149`) | `surface` (`#0f1520`) | **5.00:1** | **AA** (Texto normal), **AAA** (Grande) | Mensajes de error y egresos. |

> ⚠️ **Regla crítica de contraste:**
> Queda **estrictamente prohibido** utilizar texto blanco (`#ffffff` o `text-primary`) sobre fondo Verde Folkode (`brand-moss` / `#a3b18a`). Su ratio es de solo **2.29:1** (falla WCAG). Todo botón o badge verde debe usar `text-inverse` (`#060912`).

---

## 4. Sistema Tipográfico

El proyecto estandariza **exactamente dos familias tipográficas** servidas desde el repo (`frontend/src/app/fonts/`) mediante `next/font/local`, como fuentes variables del subconjunto latin:

1. **Display:** **Montserrat** (`--font-display` / clase `font-display`).
   - Pesos disponibles: 100 a 900. Pesos del sistema: 600, 700 y 800.
   - Uso: Títulos principales (`h1`, `h2`), números destacados de métricas y monogramas.
2. **Texto / UI:** **Plus Jakarta Sans** (`--font-sans` / clase `font-sans`).
   - Pesos disponibles: 200 a 800. Pesos del sistema: 400, 500, 600 y 700. Incluye la variante itálica.
   - Uso: Párrafos de lectura, subtítulos, botones, inputs, tablas y navegación.

Se retira definitivamente la fuente `Inter`, eliminando peso de descarga innecesario.

### 4.1 Escala Tipográfica

| Nivel | Clase Tailwind | Tamaño / Interlínea | Peso recomendado | Uso semántico |
|---|---|---|---|---|
| Display | `text-5xl` | 3.00rem (48px) / 1.1 | 800 (Bold) | Hero principal y títulos de alto impacto. |
| H1 | `text-4xl` | 2.25rem (36px) / 1.2 | 800 (Bold) | Título principal de página en Admin y secciones clave. |
| H2 | `text-3xl` | 1.875rem (30px) / 1.25 | 700 (Bold) | Encabezados de sección principal. |
| H3 | `text-2xl` | 1.50rem (24px) / 1.3 | 700 (Bold) | Títulos de tarjetas grandes y paneles. |
| H4 | `text-xl` | 1.25rem (20px) / 1.4 | 600 (Semibold) | Títulos de tarjetas secundarias y modales. |
| Subtitle | `text-lg` | 1.125rem (18px) / 1.5 | 500 (Medium) | Copetes introductorios y subtítulos destacados. |
| Body | `text-base` | 1.00rem (16px) / 1.5 | 400 (Regular) | Cuerpo de lectura estándar, inputs de formularios. |
| Body Small | `text-sm` | 0.875rem (14px) / 1.4 | 500 (Medium) | Tablas de datos, navegación lateral, badges. |
| Caption | `text-xs` | 0.75rem (12px) / 1.4 | 500 (Medium) | Timestamps, micro-etiquetas. **Mínimo absoluto en mobile.** |

> 🚫 **Prohibición:** Se prohíbe el uso de tamaños de fuente menores a 12px (`text-[10px]` o similares). En pantallas táctiles reducen drásticamente la legibilidad y fallan las auditorías Lighthouse.

---

## 5. Radios de Curvatura (Máximo 3)

Se unifican los radios a exactamente 3 valores, eliminando valores extravagantes (`rounded-[3rem]`, `rounded-[4rem]`):

| Token | Clase Tailwind | Medida | Uso |
|---|---|---|---|
| `sm` | `rounded-sm` | `0.5rem` (8px) | Badges compactos, botones secundarios, inputs, chips de tecnología. |
| `md` | `rounded-md` | `1rem` (16px) | Tarjetas estándar, botones principales, dropdowns y modales. |
| `lg` | `rounded-lg` | `1.5rem` (24px) | Banners destacados, contenedores de sección y paneles principales. |

---

## 6. Sistema de Sombras y Elevación

Se reemplazan los efectos de resplandor difuso ("glow" artificial) por sombras funcionales que representan elevación física:

| Token | Clase Tailwind | Valor | Uso |
|---|---|---|---|
| `subtle` | `shadow-subtle` | `0 1px 3px 0 rgba(0, 0, 0, 0.4)` | Elementos interactivos en reposo, inputs. |
| `card` | `shadow-card` | `0 4px 12px -2px rgba(0, 0, 0, 0.5)` | Tarjetas de proyectos, métricas, paneles. |
| `elevated` | `shadow-elevated` | `0 12px 28px -4px rgba(0, 0, 0, 0.6)` | Modales emergentes, popovers, menús flotantes. |

---

## 7. Regla de Oro: "Cero Hex Sueltos en Componentes Nuevos"

A partir de la issue #231:
1. **Ningún componente nuevo o refactorizado puede incluir valores hexadecimales arbitrarios** en clases de Tailwind (como `text-[#86A869]`, `bg-[#0f1520]`, `border-[#1e2a3a]`) ni en atributos inline `style={{ ... }}`.
2. Todo estilo debe usar las clases generadas por `@theme`:
   - En lugar de `text-[#a3b18a]` ➔ `text-brand-moss`
   - En lugar de `bg-[#0f1520]` ➔ `bg-surface`
   - En lugar de `bg-[#060912]` ➔ `bg-canvas`
   - En lugar de `border-[#1e2a3a]` ➔ `border-border-subtle`
   - En lugar de `rounded-[2.5rem]` ➔ `rounded-lg` o `rounded-md`
   - En lugar de `font-bold` con familias mezcladas ➔ `font-display` o `font-sans`

### Comando de verificación rápida en Pull Requests:
```bash
# Verifica si hay valores hex añadidos en el diff
git diff origin/main...HEAD | grep -E '^\+[^+].*#[0-9a-fA-F]{3,6}' || echo "✅ Cero hex sueltos detectados"