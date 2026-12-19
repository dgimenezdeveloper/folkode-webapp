// El seed tiene que poder correrse varias veces sobre la misma base (#277).
// Se prueba contra una base en memoria que respeta las claves únicas del schema:
// id en todos los modelos, email en User y slug en Project.
import { sembrar } from "./sembrar";

type Registro = Record<string, unknown>;

const UNICAS: Record<string, string[]> = {
  user: ["id", "email"],
  project: ["id", "slug"],
};

function baseEnMemoria() {
  const tablas: Record<string, Registro[]> = {};
  let siguienteId = 0;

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
        if (existente) return Object.assign(existente, update);
        return insertar(create);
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
  };

  const contar = async () => ({
    usuarios: await modelos.user.count(),
    equipo: await modelos.teamMember.count(),
    clientes: await modelos.client.count(),
    proyectos: await modelos.project.count(),
    transacciones: await modelos.transaction.count(),
    testimonios: await modelos.testimonial.count(),
  });

  return { prisma: modelos, contar };
}

const entorno = { SEED_ADMIN_PASSWORD: "contraseña-de-prueba" };
const silenciar = () => {};

describe("seed del backend (#277)", () => {
  it("se puede correr dos veces sin errores ni duplicados", async () => {
    const { prisma, contar } = baseEnMemoria();

    await sembrar(prisma as never, entorno, silenciar);
    const primera = await contar();
    await sembrar(prisma as never, entorno, silenciar);

    expect(primera).toEqual({
      usuarios: 1,
      equipo: 2,
      clientes: 3,
      proyectos: 5,
      transacciones: 7,
      testimonios: 3,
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
