import { fetchApi, API_URL, ApiError } from "@/services/api";

describe("fetchApi", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it("retorna los datos parseados en una respuesta exitosa y serializa body JSON", async () => {
    const mockData = { id: "1", title: "Proyecto Folkode" };
    const mockJson = jest.fn().mockResolvedValue(mockData);

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 200,
      json: mockJson,
    });

    const result = await fetchApi<typeof mockData>("/api/projects", {
      method: "POST",
      body: { title: "Proyecto Folkode" } as unknown as BodyInit,
    });

    expect(result).toEqual(mockData);
    expect(global.fetch).toHaveBeenCalledWith(
      `${API_URL}/api/projects`,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ title: "Proyecto Folkode" }),
      }),
    );

    const [, callOptions] = (global.fetch as jest.Mock).mock.calls[0];
    expect((callOptions.headers as Headers).get("Content-Type")).toBe(
      "application/json",
    );
  });

  it("no fuerza Content-Type application/json cuando el body es FormData", async () => {
    const formData = new FormData();
    formData.append("title", "Con archivo");
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 201,
      json: jest.fn().mockResolvedValue({ id: "2" }),
    });

    await fetchApi("/api/projects", {
      method: "POST",
      body: formData,
    });

    const [, callOptions] = (global.fetch as jest.Mock).mock.calls[0];
    expect(callOptions.body).toBe(formData);
    expect((callOptions.headers as Headers).get("Content-Type")).toBeNull();
  });

  it("retorna un objeto vacío cuando la respuesta es 204 No Content", async () => {
    const mockJson = jest.fn();

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 204,
      json: mockJson,
    });

    const result = await fetchApi<Record<string, never>>("/api/clients/1", {
      method: "DELETE",
    });

    expect(result).toEqual({});
    expect(mockJson).not.toHaveBeenCalled();
  });

  it("lanza ApiError cuando la respuesta HTTP no es exitosa", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 400,
      json: jest.fn().mockResolvedValue({ message: "Solicitud inválida" }),
    });

    await expect(fetchApi("/api/projects", { method: "POST" })).rejects.toThrow(
      "Solicitud inválida",
    );
  });

  it("usa el mensaje de fallback con el status si el backend no envía error ni message", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 500,
      json: jest.fn().mockResolvedValue({}),
    });

    await expect(fetchApi("/api/projects")).rejects.toThrow("Error HTTP 500");
  });

  it("lanza ApiError con details cuando el backend responde errores de validación", async () => {
    const details = [
      { field: "title", message: "title es requerido" },
      { field: "slug", message: "slug es requerido" },
    ];

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 400,
      json: jest.fn().mockResolvedValue({
        error: "Error de validación",
        code: "VALIDATION_ERROR",
        status: 400,
        details,
      }),
    });

    try {
      await fetchApi("/api/projects", {
        method: "POST",
        body: {} as unknown as BodyInit,
      });
      throw new Error("Debería haber lanzado ApiError");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        message: "Error de validación",
        status: 400,
        code: "VALIDATION_ERROR",
        details,
      });
    }
  });

  it("usa el mensaje de fallback cuando la respuesta de error no es JSON válido", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 502,
      json: jest.fn().mockRejectedValue(new SyntaxError("Unexpected token")),
    });

    try {
      await fetchApi("/api/projects");
      throw new Error("Debería haber lanzado ApiError");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({
        message: "Error HTTP 502",
        status: 502,
        details: undefined,
      });
    }
  });

  it("propaga el error cuando falla la red", async () => {
    (global.fetch as jest.Mock).mockRejectedValue(
      new TypeError("Failed to fetch"),
    );

    await expect(fetchApi("/api/projects")).rejects.toThrow("Failed to fetch");
  });
});
