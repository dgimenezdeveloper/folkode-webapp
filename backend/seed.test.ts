// El seed tiene que poder correrse varias veces sobre la misma base (#277).
// Se prueba contra una base en memoria que respeta las claves únicas del schema:
// id en todos los modelos, email en User y slug en Project.
import {
  MessageStatus,
  ProjectCategory,
  ProjectStatus,
  Role,
  TransactionType,
} from "@prisma/client";
import { sembrar } from "./sembrar";

type Registro = Record<string, unknown>;

const UNICAS: Record<string, string[]> = {
  user: ["id", "email"],
  project: ["id", "slug"],
};

function baseEnMemoria() {
  const tablas: Record<string, Registro[]> = {};
  let siguienteId = 0;
  let reloj = 0;

  const modelo = (nombre: string) => {
    const filas = (tablas[nombre] ??= []);
    const unicas = UNICAS[nombre] ?? ["id"];

    const buscar = (where: Registro) => {
      const claves = Object.keys(where);
      if (claves.length !== 1 || !unicas.includes(claves[0])) {
        throw new Error(`${nombre}: where tiene que usar una clave única (${unicas.join(", ")})`);
      }
      return filas.find((fila) => fila[claves[0]] === where[claves[0]]);
    };

    const insertar = (data: Registro) => {
      const fila: Registro = { id: `cuid-${++siguienteId}`, ...data };
      for (const clave of unicas) {
        if (filas.some((otra) => otra[clave] === fila[clave])) {
          throw new Error(`${nombre}: ${clave} duplicado (${String(fila[clave])})`);
        }
      }
      filas.push(fila);
      return fila;
    };

    return {
      create: async ({ data }: { data: Registro }) => insertar(data),
      upsert: async ({ where, update, create }: { where: Registro; update: Registro; create: Registro }) => {
        const existente = buscar(where);
        // updatedAt como en Prisma: cambia en cada escritura y ordena el listado.
        if (existente) return Object.assign(existente, update, { updatedAt: ++reloj });
        return Object.assign(insertar(create), { updatedAt: ++reloj });
      },
      deleteMany: async ({ where }: { where: { projectId: { in: unknown[] } } }) => {
        const quedan = filas.filter((fila) => !where.projectId.in.includes(fila.projectId));
        filas.splice(0, filas.length, ...quedan);
      },
      count: async () => filas.length,
      findMany: async () => filas,
    };
  };

  const modelos = {
    user: modelo("user"),
    teamMember: modelo("teamMember"),
    client: modelo("client"),
    project: modelo("project"),
    transaction: modelo("transaction"),
    testimonial: modelo("testimonial"),
    contactMessage: modelo("contactMessage"),
    projectImage: modelo("projectImage"),
    projectSection: modelo("projectSection"),
  };

  const contar = async () => ({
    usuarios: await modelos.user.count(),
    equipo: await modelos.teamMember.count(),
    clientes: await modelos.client.count(),
    proyectos: await modelos.project.count(),
    transacciones: await modelos.transaction.count(),
    testimonios: await modelos.testimonial.count(),
    mensajes: await modelos.contactMessage.count(),
    imagenes: await modelos.projectImage.count(),
    secciones: await modelos.projectSection.count(),
  });

  return { prisma: modelos, contar };
}

const entorno = {
  SEED_ADMIN_PASSWORD: "contraseña-de-prueba",
  SEED_ROLES_PASSWORD: "otra-de-prueba",
};
const silenciar = () => {};

describe("seed del backend (#277)", () => {
  it("se puede correr dos veces sin errores ni duplicados", async () => {
    const { prisma, contar } = baseEnMemoria();

    await sembrar(prisma as never, entorno, silenciar);
    const primera = await contar();
    await sembrar(prisma as never, entorno, silenciar);

    expect(primera).toEqual({
      usuarios: 3,
      equipo: 2,
      clientes: 5,
      proyectos: 9,
      transacciones: 9,
      testimonios: 4,
      mensajes: 4,
      imagenes: 3,
      secciones: 2,
    });
    expect(await contar()).toEqual(primera);
  });

  it("vincula proyectos, transacciones y testimonios a clientes que existen", async () => {
    const { prisma } = baseEnMemoria();
    await sembrar(prisma as never, entorno, silenciar);

    const ids = new Set((await prisma.client.findMany()).map((c) => c.id));
    const conCliente = [
      ...(await prisma.project.findMany()),
      ...(await prisma.transaction.findMany()),
      ...(await prisma.testimonial.findMany()),
    ].filter((fila) => fila.clientId);

    expect(conCliente.length).toBeGreaterThan(0);
    for (const fila of conCliente) expect(ids.has(fila.clientId as string)).toBe(true);
  });

  it("no pisa la contraseña del admin en la segunda corrida", async () => {
    const { prisma } = baseEnMemoria();
    await sembrar(prisma as never, entorno, silenciar);
    const [admin] = await prisma.user.findMany();
    const hashOriginal = admin.password;

    await sembrar(prisma as never, { SEED_ADMIN_PASSWORD: "otra" }, silenciar);

    expect((await prisma.user.findMany())[0].password).toBe(hashOriginal);
  });

  it("sin SEED_ADMIN_PASSWORD falla con el mensaje de siempre y no escribe nada", async () => {
    const { prisma, contar } = baseEnMemoria();

    await expect(sembrar(prisma as never, {}, silenciar)).rejects.toThrow(
      "Falta SEED_ADMIN_PASSWORD: definila en backend/.env antes de correr el seed."
    );
    expect(Object.values(await contar()).every((n) => n === 0)).toBe(true);
  });
});

describe("cobertura de casos del admin (#188)", () => {
  const sembrado = async (env: Record<string, string> = entorno) => {
    const base = baseEnMemoria();
    await sembrar(base.prisma as never, env, silenciar);
    return base;
  };
  const valores = (filas: Registro[], campo: string) => new Set(filas.map((fila) => fila[campo]));

  it("usa todos los valores de cada enum", async () => {
    const { prisma } = await sembrado();
    const proyectos = await prisma.project.findMany();

    expect(valores(await prisma.user.findMany(), "role")).toEqual(new Set(Object.values(Role)));
    expect(valores(proyectos, "category")).toEqual(new Set(Object.values(ProjectCategory)));
    expect(valores(proyectos, "status")).toEqual(new Set(Object.values(ProjectStatus)));
    expect(valores(await prisma.transaction.findMany(), "type")).toEqual(new Set(Object.values(TransactionType)));
    expect(valores(await prisma.contactMessage.findMany(), "status")).toEqual(new Set(Object.values(MessageStatus)));
  });

  it("tiene un cliente que se puede borrar y otro frenado solo por un testimonio", async () => {
    const { prisma } = await sembrado();
    const conProyecto = valores(await prisma.project.findMany(), "clientId");
    const conTestimonio = valores(await prisma.testimonial.findMany(), "clientId");
    const sinProyecto = (await prisma.client.findMany()).filter((c) => !conProyecto.has(c.id));

    expect(sinProyecto.some((c) => !conTestimonio.has(c.id))).toBe(true);
    expect(sinProyecto.some((c) => conTestimonio.has(c.id))).toBe(true);
  });

  it("vincula transacciones a proyectos que existen", async () => {
    const { prisma } = await sembrado();
    const ids = valores(await prisma.project.findMany(), "id");
    const conProyecto = (await prisma.transaction.findMany()).filter((t) => t.projectId);

    expect(conProyecto.length).toBeGreaterThan(0);
    for (const fila of conProyecto) expect(ids.has(fila.projectId)).toBe(true);
  });

  // El formulario de edición reemplaza imágenes y secciones por filas con otro id.
  it("no duplica imágenes ni secciones si se editó un proyecto entre dos corridas", async () => {
    const { prisma, contar } = await sembrado();
    const antes = await contar();
    for (const fila of await prisma.projectImage.findMany()) fila.id = `editada-${fila.id}`;
    for (const fila of await prisma.projectSection.findMany()) fila.id = `editada-${fila.id}`;

    await sembrar(prisma as never, entorno, silenciar);

    expect(await contar()).toEqual(antes);
  });

  it("usa direcciones absolutas en las imágenes, como exige el formulario", async () => {
    const { prisma } = await sembrado();
    for (const imagen of await prisma.projectImage.findMany()) {
      expect(imagen.url).toMatch(/^https:\/\/placehold\.co\/.+\/png/);
    }
  });

  // El panel ordena por updatedAt descendente y muestra 8 por página.
  it("deja el proyecto con imágenes en la primera página del listado, también al volver a correr", async () => {
    const { prisma } = await sembrado();
    await sembrar(prisma as never, entorno, silenciar);
    const listado = [...(await prisma.project.findMany())].sort((a, b) => Number(b.updatedAt) - Number(a.updatedAt));
    const [imagen] = await prisma.projectImage.findMany();

    expect(listado[0].id).toBe(imagen.projectId);
    expect(listado.slice(8).map((p) => p.slug)).toEqual(["feria-barrial"]);
  });

  it("sin SEED_ROLES_PASSWORD crea solo el admin", async () => {
    const { prisma } = await sembrado({ SEED_ADMIN_PASSWORD: "x" });
    expect(valores(await prisma.user.findMany(), "role")).toEqual(new Set([Role.ADMIN]));
  });
});
