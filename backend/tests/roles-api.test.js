import {
  jest,
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  beforeEach,
} from "@jest/globals";
import jwt from "jsonwebtoken";
import { app } from "../src/app.js";
import { getById } from "../src/services/project.service.js";
import { prisma } from "../src/lib/prisma.js";
import { logger } from "../src/lib/logger.js";

process.env.AUTH_SECRET = "clave-de-prueba";

const stub = (model, impl) =>
  Object.defineProperty(prisma, model, { value: impl, configurable: true });

let server;
let base;
let project;
let client;
let transaction;

const token = () => jwt.sign({ userId: "u1" }, process.env.AUTH_SECRET);

const req = (url, { method = "GET", body, auth = true } = {}) =>
  fetch(base + url, {
    method,
    headers: {
      ...(auth && { Authorization: `Bearer ${token()}` }),
      ...(body && { "Content-Type": "application/json" }),
    },
    body: body && JSON.stringify(body),
  });

const conRol = (role) =>
  stub("user", { findUnique: async () => ({ id: "u1", role }) });

const proyectoValido = {
  title: "Sitio Folkode",
  slug: "sitio-folkode",
  description: "Descripción del proyecto",
  category: "WEB",
  status: "COMPLETED",
};

const clienteValido = { firstName: "Cliente", lastName: "Test" };
const transaccionValida = {
  type: "INCOME",
  amount: 1000,
  description: "Anticipo",
};

beforeAll(() => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}/api`;
});

afterAll(() => server.close());

beforeEach(() => {
  jest.spyOn(logger, "error").mockImplementation(() => {});

  project = {
    count: jest.fn(async () => 0),
    findMany: jest.fn(async () => []),
    findUnique: jest.fn(async ({ where }) =>
      where.slug ? null : { id: "p1", slug: "sitio-folkode" },
    ),
    create: jest.fn(async ({ data }) => ({ id: "p1", ...data })),
    update: jest.fn(async ({ data }) => ({ id: "p1", ...data })),
    delete: jest.fn(async () => ({ id: "p1" })),
  };
  stub("project", project);

  client = {
    count: jest.fn(async () => 0),
    findMany: jest.fn(async () => []),
    findUnique: jest.fn(async () => ({ id: "c1", projects: [] })),
    create: jest.fn(async ({ data }) => ({ id: "c1", ...data })),
    update: jest.fn(async ({ data }) => ({ id: "c1", ...data })),
    delete: jest.fn(async () => ({ id: "c1" })),
  };
  stub("client", client);

  transaction = {
    aggregate: jest.fn(async () => ({ _sum: { amount: null } })),
    findMany: jest.fn(async () => []),
    findUnique: jest.fn(async () => ({ id: "t1" })),
    create: jest.fn(async ({ data }) => ({ id: "t1", ...data })),
    update: jest.fn(async ({ data }) => ({ id: "t1", ...data })),
    delete: jest.fn(async () => ({ id: "t1" })),
  };
  stub("transaction", transaction);

  stub("contactMessage", { count: jest.fn(async () => 0) });
});

describe("Matriz de permisos por rol (#222)", () => {
  describe("/api/projects (ADMIN y EDITOR)", () => {
    it("ADMIN puede listar, consultar, crear, actualizar y eliminar proyectos", async () => {
      conRol("ADMIN");

      expect((await req("/projects")).status).toBe(200);
      expect((await req("/projects/p1")).status).toBe(200);
      expect(
        (await req("/projects", { method: "POST", body: proyectoValido }))
          .status,
      ).toBe(201);
      expect(
        (await req("/projects/p1", { method: "PUT", body: proyectoValido }))
          .status,
      ).toBe(200);
      expect((await req("/projects/p1", { method: "DELETE" })).status).toBe(
        200,
      );
    });

    it("EDITOR puede listar, consultar, crear y actualizar proyectos, pero recibe 403 al eliminar", async () => {
      conRol("EDITOR");

      expect((await req("/projects")).status).toBe(200);
      expect((await req("/projects/p1")).status).toBe(200);
      expect(
        (await req("/projects", { method: "POST", body: proyectoValido }))
          .status,
      ).toBe(201);
      expect(
        (await req("/projects/p1", { method: "PUT", body: proyectoValido }))
          .status,
      ).toBe(200);

      const resDelete = await req("/projects/p1", { method: "DELETE" });
      expect(resDelete.status).toBe(403);
      expect(await resDelete.json()).toMatchObject({
        code: "FORBIDDEN",
        status: 403,
      });
      expect(project.delete).not.toHaveBeenCalled();
    });

    it("para EDITOR, GET /api/projects y GET /api/projects/:id omiten transactions, reducen client a id/name/company y no buscan por email", async () => {
      conRol("EDITOR");

      await req("/projects?search=acme");
      const listArgs = project.findMany.mock.calls[0][0];
      expect(listArgs.include.client).toEqual({
        select: { id: true, name: true, company: true },
      });
      expect(JSON.stringify(listArgs.where)).not.toContain("email");

      await req("/projects/p1");
      const detailArgs = project.findUnique.mock.calls[0][0];
      expect(detailArgs.include.client).toEqual({
        select: { id: true, name: true, company: true },
      });
      expect(detailArgs.include).not.toHaveProperty("transactions");
    });

    it("para ADMIN, GET /api/projects busca por email y GET /api/projects/:id incluye client completo y transactions", async () => {
      conRol("ADMIN");

      await req("/projects?search=acme");
      const listArgs = project.findMany.mock.calls[0][0];
      expect(listArgs.include.client).toBe(true);
      expect(JSON.stringify(listArgs.where)).toContain("email");

      await req("/projects/p1");
      const detailArgs = project.findUnique.mock.calls[0][0];
      expect(detailArgs.include.client).toBe(true);
      expect(detailArgs.include).toHaveProperty("transactions");
    });

    it("PUT /api/projects/:id sin clientId o como EDITOR no modifica el clientId existente", async () => {
      conRol("ADMIN");
      await req("/projects/p1", { method: "PUT", body: proyectoValido });
      expect(project.update.mock.calls[0][0].data).not.toHaveProperty(
        "clientId",
      );

      await req("/projects/p1", {
        method: "PUT",
        body: { ...proyectoValido, clientId: null },
      });
      expect(project.update.mock.calls[1][0].data.clientId).toBeNull();

      conRol("EDITOR");
      await req("/projects/p1", {
        method: "PUT",
        body: { ...proyectoValido, clientId: "c1" },
      });
      expect(project.update.mock.calls[2][0].data).not.toHaveProperty(
        "clientId",
      );
    });

    it("POST /api/projects como EDITOR ignora clientId y lo guarda en null", async () => {
      conRol("EDITOR");
      await req("/projects", {
        method: "POST",
        body: { ...proyectoValido, clientId: "c1" },
      });
      expect(project.create.mock.calls[0][0].data.clientId).toBeNull();
    });

    it("VIEWER recibe 403 FORBIDDEN en todas las rutas de proyectos y no toca la base", async () => {
      conRol("VIEWER");

      const respuestas = await Promise.all([
        req("/projects"),
        req("/projects/p1"),
        req("/projects", { method: "POST", body: proyectoValido }),
        req("/projects/p1", { method: "PUT", body: proyectoValido }),
        req("/projects/p1", { method: "DELETE" }),
      ]);

      for (const res of respuestas) {
        expect(res.status).toBe(403);
        expect(await res.json()).toMatchObject({
          code: "FORBIDDEN",
          status: 403,
        });
      }
      expect(project.findMany).not.toHaveBeenCalled();
      expect(project.create).not.toHaveBeenCalled();
      expect(project.update).not.toHaveBeenCalled();
      expect(project.delete).not.toHaveBeenCalled();
    });

    it("el servicio trata como restringido a cualquier rol que no sea ADMIN", async () => {
      await getById("p1", { role: undefined });

      const args = project.findUnique.mock.calls[0][0];
      expect(args.include.client).toEqual({
        select: { id: true, name: true, company: true },
      });
      expect(args.include).not.toHaveProperty("transactions");
    });

    it("EDITOR recibe 403 en GET /api/projects/options", async () => {
      conRol("EDITOR");

      expect((await req("/projects/options")).status).toBe(403);
      expect(project.findMany).not.toHaveBeenCalled();
    });

    it("POST y PUT responden a EDITOR con el cliente reducido", async () => {
      conRol("EDITOR");
      await req("/projects", { method: "POST", body: proyectoValido });
      await req("/projects/p1", { method: "PUT", body: proyectoValido });

      const reducido = { select: { id: true, name: true, company: true } };
      expect(project.create.mock.calls[0][0].include.client).toEqual(reducido);
      expect(project.update.mock.calls[0][0].include.client).toEqual(reducido);
    });

    it("sin token responde 401 UNAUTHORIZED", async () => {
      const res = await req("/projects", { auth: false });
      expect(res.status).toBe(401);
      expect(await res.json()).toMatchObject({
        code: "UNAUTHORIZED",
        status: 401,
      });
    });
  });

  describe("/api/clients (solo ADMIN)", () => {
    it("ADMIN puede operar sobre clientes", async () => {
      conRol("ADMIN");

      expect((await req("/clients")).status).toBe(200);
      expect((await req("/clients/c1")).status).toBe(200);
      expect(
        (await req("/clients", { method: "POST", body: clienteValido })).status,
      ).toBe(201);
      expect(
        (await req("/clients/c1", { method: "PUT", body: clienteValido }))
          .status,
      ).toBe(200);
      expect((await req("/clients/c1", { method: "DELETE" })).status).toBe(204);
    });

    it.each(["EDITOR", "VIEWER"])(
      "%s recibe 403 FORBIDDEN en todos los endpoints de clientes",
      async (role) => {
        conRol(role);

        const respuestas = await Promise.all([
          req("/clients"),
          req("/clients/c1"),
          req("/clients", { method: "POST", body: clienteValido }),
          req("/clients/c1", { method: "PUT", body: clienteValido }),
          req("/clients/c1", { method: "DELETE" }),
        ]);

        for (const res of respuestas) {
          expect(res.status).toBe(403);
          expect(await res.json()).toMatchObject({
            code: "FORBIDDEN",
            status: 403,
          });
        }
        expect(client.findMany).not.toHaveBeenCalled();
        expect(client.findUnique).not.toHaveBeenCalled();
        expect(client.create).not.toHaveBeenCalled();
        expect(client.update).not.toHaveBeenCalled();
        expect(client.delete).not.toHaveBeenCalled();
      },
    );
  });

  describe("/api/transactions (solo ADMIN)", () => {
    it("ADMIN puede operar sobre transacciones", async () => {
      conRol("ADMIN");

      expect((await req("/transactions")).status).toBe(200);
      expect((await req("/transactions/t1")).status).toBe(200);
      expect(
        (
          await req("/transactions", {
            method: "POST",
            body: transaccionValida,
          })
        ).status,
      ).toBe(201);
      expect(
        (
          await req("/transactions/t1", {
            method: "PUT",
            body: transaccionValida,
          })
        ).status,
      ).toBe(200);
      expect((await req("/transactions/t1", { method: "DELETE" })).status).toBe(
        204,
      );
    });

    it.each(["EDITOR", "VIEWER"])(
      "%s recibe 403 FORBIDDEN en todos los endpoints de transacciones",
      async (role) => {
        conRol(role);

        const respuestas = await Promise.all([
          req("/transactions"),
          req("/transactions/t1"),
          req("/transactions", { method: "POST", body: transaccionValida }),
          req("/transactions/t1", { method: "PUT", body: transaccionValida }),
          req("/transactions/t1", { method: "DELETE" }),
        ]);

        for (const res of respuestas) {
          expect(res.status).toBe(403);
          expect(await res.json()).toMatchObject({
            code: "FORBIDDEN",
            status: 403,
          });
        }
        expect(transaction.findMany).not.toHaveBeenCalled();
        expect(transaction.findUnique).not.toHaveBeenCalled();
        expect(transaction.create).not.toHaveBeenCalled();
        expect(transaction.update).not.toHaveBeenCalled();
        expect(transaction.delete).not.toHaveBeenCalled();
      },
    );
  });

  describe("/api/stats (solo ADMIN)", () => {
    it("ADMIN recibe 200 y EDITOR/VIEWER reciben 403 FORBIDDEN", async () => {
      conRol("ADMIN");
      expect((await req("/stats")).status).toBe(200);

      for (const role of ["EDITOR", "VIEWER"]) {
        conRol(role);
        const res = await req("/stats");
        expect(res.status).toBe(403);
        expect(await res.json()).toMatchObject({
          code: "FORBIDDEN",
          status: 403,
        });
      }
    });
  });
});
