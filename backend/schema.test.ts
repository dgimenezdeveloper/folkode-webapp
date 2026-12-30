// Evita que el schema de Prisma y los tipos que lo reflejan se desincronicen (#184).
// El frontend no usa Prisma: copia los modelos a mano en frontend/src/lib/db/types.ts
// y los enums de proyectos en frontend/src/types/index.ts; el backend repite los enums
// en las validaciones zod. Si cambiás el schema, actualizá esos archivos.
import { readFileSync } from "fs";
import path from "path";

const raiz = path.join(__dirname, "..");
const leer = (ruta: string) => readFileSync(path.join(raiz, ruta), "utf8");

const schema = leer("backend/prisma/schema.prisma");
const tiposDb = leer("frontend/src/lib/db/types.ts");
const tiposFront = leer("frontend/src/types/index.ts");
const validacion = leer("backend/src/validations/project.validation.js");

const ordenar = (valores: string[]) => [...valores].sort();

function bloques(fuente: string, regex: RegExp): Map<string, string> {
  const resultado = new Map<string, string>();
  for (const m of fuente.matchAll(regex)) resultado.set(m[1], m[2]);
  return resultado;
}

const enumsPrisma = new Map(
  [...bloques(schema, /^enum (\w+) \{([^}]*)\}/gm)].map(([nombre, cuerpo]) => [
    nombre,
    ordenar(cuerpo.split("\n").map((l) => l.trim()).filter((l) => /^\w+$/.test(l))),
  ]),
);

const modelosPrisma = bloques(schema, /^model (\w+) \{([^}]*)\}/gm);
const nombresDeModelos = new Set(modelosPrisma.keys());
const nombresDeEnums = new Set(enumsPrisma.keys());

// Campos escalares y enums del modelo (sin relaciones ni atributos de bloque @@).
function camposEscalares(cuerpo: string): string[] {
  return ordenar(
    cuerpo
      .split("\n")
      .map((l) => l.trim().split(/\s+/))
      .filter(([campo, tipo]) => campo && tipo && /^\w+$/.test(campo))
      .filter(([, tipo]) => {
        const base = tipo.replace(/[?[\]]/g, "");
        return !nombresDeModelos.has(base) || nombresDeEnums.has(base);
      })
      .map(([campo]) => campo),
  );
}

function camposDeInterfaz(fuente: string, nombre: string): string[] {
  const cuerpo = fuente.match(new RegExp(`export interface ${nombre} \\{([^}]*)\\}`))?.[1];
  if (cuerpo === undefined) throw new Error(`No existe la interfaz ${nombre}`);
  return ordenar([...cuerpo.matchAll(/^\s*(\w+)\??:/gm)].map((m) => m[1]));
}

const TIPOS_TS: Record<string, string> = {
  String: "string",
  Int: "number",
  BigInt: "bigint",
  Bytes: "Uint8Array",
  Float: "number",
  Decimal: "number",
  Boolean: "boolean",
  DateTime: "Date",
};

// "campo: tipo" de cada escalar, con la nulabilidad del schema (`?` es `| null`).
function tiposEsperados(cuerpo: string): string[] {
  const escalares = new Set(camposEscalares(cuerpo));
  return ordenar(
    cuerpo
      .split("\n")
      .map((l) => l.trim().split(/\s+/))
      .filter(([campo]) => escalares.has(campo))
      .map(([campo, tipo]) => {
        const base = tipo.replace(/[?[\]]/g, "");
        const ts = nombresDeEnums.has(base) ? base : (TIPOS_TS[base] ?? `sin equivalente (${base})`);
        const lista = tipo.replace("?", "").endsWith("[]") ? "[]" : "";
        return `${campo}: ${ts}${lista}${tipo.endsWith("?") ? " | null" : ""}`;
      }),
  );
}

function tiposDeInterfaz(fuente: string, nombre: string): string[] {
  const cuerpo = fuente.match(new RegExp(`export interface ${nombre} \\{([^}]*)\\}`))?.[1] ?? "";
  return ordenar([...cuerpo.matchAll(/^\s*(\w+):[ \t]*(.+?);?[ \t]*$/gm)].map((m) => `${m[1]}: ${m[2]}`));
}

const valoresDeUnion = (fuente: string, tipo: string) =>
  ordenar(
    [...(fuente.match(new RegExp(`export type ${tipo} =([^\\n]*\\n(?:\\s*\\|[^\\n]*\\n)*)`))?.[1] ?? "")
      .matchAll(/'(\w+)'/g)].map((m) => m[1]),
  );

const clavesDeRecord = (fuente: string, constante: string) =>
  ordenar(
    [...(fuente.match(new RegExp(`export const ${constante}[^{]*\\{([^}]*)\\}`))?.[1] ?? "")
      .matchAll(/^\s*(\w+):/gm)].map((m) => m[1]),
  );

const valoresDeArreglo = (fuente: string, constante: string) =>
  ordenar(
    [...(fuente.match(new RegExp(`const ${constante} = \\[([^\\]]*)\\]`))?.[1] ?? "")
      .matchAll(/"(\w+)"/g)].map((m) => m[1]),
  );

describe("schema de Prisma frente a los tipos que lo reflejan (#184)", () => {
  it("lee los modelos y enums del schema", () => {
    expect(modelosPrisma.size).toBeGreaterThan(0);
    expect(enumsPrisma.get("Role")).toEqual(["ADMIN", "EDITOR", "VIEWER"]);
  });

  it.each([...enumsPrisma.keys()])("el enum %s coincide con frontend/src/lib/db/types.ts", (nombre) => {
    const cuerpo = tiposDb.match(new RegExp(`export enum ${nombre} \\{([^}]*)\\}`))?.[1];
    expect(cuerpo).toBeDefined();
    const valores = ordenar([...(cuerpo ?? "").matchAll(/^\s*(\w+)\s*=/gm)].map((m) => m[1]));
    expect(valores).toEqual(enumsPrisma.get(nombre));
  });

  it.each([...modelosPrisma.keys()])("el modelo %s tiene los mismos campos en frontend/src/lib/db/types.ts", (nombre) => {
    expect(camposDeInterfaz(tiposDb, nombre)).toEqual(camposEscalares(modelosPrisma.get(nombre) ?? ""));
  });

  it.each([...modelosPrisma.keys()])("el modelo %s tiene los mismos tipos y nulabilidad", (nombre) => {
    expect(tiposDeInterfaz(tiposDb, nombre)).toEqual(tiposEsperados(modelosPrisma.get(nombre) ?? ""));
  });

  it.each(["ProjectCategory", "ProjectStatus"])("%s coincide en frontend/src/types/index.ts", (nombre) => {
    expect(valoresDeUnion(tiposFront, nombre)).toEqual(enumsPrisma.get(nombre));
  });

  it("las etiquetas en español cubren todas las categorías y estados", () => {
    expect(clavesDeRecord(tiposFront, "PROJECT_CATEGORIES")).toEqual(enumsPrisma.get("ProjectCategory"));
    expect(clavesDeRecord(tiposFront, "PROJECT_STATUS")).toEqual(enumsPrisma.get("ProjectStatus"));
  });

  it("la validación de proyectos acepta exactamente las categorías y estados del schema", () => {
    expect(valoresDeArreglo(validacion, "allowedCategories")).toEqual(enumsPrisma.get("ProjectCategory"));
    expect(valoresDeArreglo(validacion, "allowedStatuses")).toEqual(enumsPrisma.get("ProjectStatus"));
  });

  it("la migración de #225 deja el dinero exacto y los arreglos nativos (#225)", () => {
    const cuerpo = (nombre: string) => modelosPrisma.get(nombre) ?? "";
    expect(cuerpo("Transaction")).toMatch(/amount\s+Decimal\s+@db\.Decimal\(12, 2\)/);
    expect(cuerpo("Project")).toMatch(/technologies\s+String\[\]/);
    expect(cuerpo("ProjectSection")).toMatch(/images\s+String\[\]/);
    expect(cuerpo("ProjectSubsection")).toMatch(/images\s+String\[\]/);
  });

  it.each([
    ["Project", "clientId"],
    ["Project", "status"],
    ["ProjectImage", "projectId"],
    ["ProjectSection", "projectId"],
    ["ProjectSubsection", "sectionId"],
    ["Testimonial", "clientId"],
    ["Testimonial", "projectId"],
    ["Transaction", "date"],
    ["Transaction", "projectId"],
    ["Transaction", "clientId"],
  ])("%s tiene un índice en %s (#225)", (modelo, campo) => {
    expect(modelosPrisma.get(modelo) ?? "").toContain(`@@index([${campo}])`);
  });
  // Relaciones entre entidades (#185): el comportamiento al borrar el padre queda escrito en el schema.
  it.each([
    ["Project", "client", "SetNull"],
    ["Transaction", "client", "SetNull"],
    ["Transaction", "project", "SetNull"],
    ["Testimonial", "client", "Restrict"],
    ["Testimonial", "project", "SetNull"],
    ["ProjectImage", "project", "Cascade"],
    ["ProjectSection", "project", "Cascade"],
    ["ProjectSubsection", "section", "Cascade"],
  ])("%s.%s declara onDelete: %s (#185)", (modelo, campo, accion) => {
    const linea = (modelosPrisma.get(modelo) ?? "")
      .split("\n")
      .find((l) => l.trim().startsWith(`${campo} `));
    expect(linea).toContain(`onDelete: ${accion}`);
  });

  it.each([
    ["Client", "projects", "Project[]"],
    ["Client", "transactions", "Transaction[]"],
    ["Project", "transactions", "Transaction[]"],
    ["Project", "testimonials", "Testimonial[]"],
  ])("%s tiene la relación inversa %s como %s (#185)", (modelo, campo, tipo) => {
    expect(modelosPrisma.get(modelo) ?? "").toMatch(new RegExp(`${campo}\\s+${tipo.replace("[]", "\\[\\]")}`));
  });
});
