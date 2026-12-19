import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import Contact from "@/components/sections/Contact";
import { API_URL } from "@/services/api";

describe("Formulario de Contacto (Contact)", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = jest.fn();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it("muestra errores de validación cuando los campos son inválidos y no envía la petición", async () => {
    render(<Contact />);

    const nameInput = screen.getByLabelText(/nombre completo/i);
    const emailInput = screen.getByLabelText(/correo electrónico/i);
    const messageInput = screen.getByLabelText(/mensaje/i);
    const form = nameInput.closest("form") as HTMLFormElement;

    fireEvent.change(nameInput, { target: { value: "A" } });
    fireEvent.change(emailInput, { target: { value: "correo-invalido" } });
    fireEvent.change(messageInput, { target: { value: "Corto" } });

    fireEvent.submit(form);

    expect(
      await screen.findByText("El nombre debe tener al menos 2 caracteres"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Ingresá un correo electrónico válido"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("El mensaje debe tener al menos 10 caracteres"),
    ).toBeInTheDocument();
    expect(global.fetch).not.toHaveBeenCalled();
  });

  it("envía el formulario correctamente, muestra confirmación y limpia los campos", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ message: "Mensaje enviado correctamente" }),
    });

    render(<Contact />);

    const nameInput = screen.getByLabelText(
      /nombre completo/i,
    ) as HTMLInputElement;
    const emailInput = screen.getByLabelText(
      /correo electrónico/i,
    ) as HTMLInputElement;
    const messageInput = screen.getByLabelText(
      /mensaje/i,
    ) as HTMLTextAreaElement;
    const form = nameInput.closest("form") as HTMLFormElement;

    fireEvent.change(nameInput, { target: { value: "Juan Pérez" } });
    fireEvent.change(emailInput, { target: { value: "juan@startup.com" } });
    fireEvent.change(messageInput, {
      target: { value: "Necesitamos desarrollar un sistema de gestión web." },
    });

    fireEvent.submit(form);

    expect(
      await screen.findByText(
        "Mensaje enviado correctamente. Te responderemos a la brevedad.",
      ),
    ).toBeInTheDocument();

    expect(global.fetch).toHaveBeenCalledWith(
      `${API_URL}/api/contact`,
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          name: "Juan Pérez",
          email: "juan@startup.com",
          message: "Necesitamos desarrollar un sistema de gestión web.",
        }),
      }),
    );

    const [, callOptions] = (global.fetch as jest.Mock).mock.calls[0];
    expect((callOptions.headers as Headers).get("Content-Type")).toBe(
      "application/json",
    );

    await waitFor(() => {
      expect(nameInput.value).toBe("");
      expect(emailInput.value).toBe("");
      expect(messageInput.value).toBe("");
    });
  });

  it("muestra error sin perder lo escrito cuando el servidor responde con error", async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 500,
      json: async () => ({ error: "Error interno" }),
    });

    render(<Contact />);

    const nameInput = screen.getByLabelText(
      /nombre completo/i,
    ) as HTMLInputElement;
    const emailInput = screen.getByLabelText(
      /correo electrónico/i,
    ) as HTMLInputElement;
    const messageInput = screen.getByLabelText(
      /mensaje/i,
    ) as HTMLTextAreaElement;
    const form = nameInput.closest("form") as HTMLFormElement;

    const writtenMessage = "Queremos cotizar una plataforma e-commerce.";
    fireEvent.change(nameInput, { target: { value: "María Gómez" } });
    fireEvent.change(emailInput, { target: { value: "maria@empresa.com" } });
    fireEvent.change(messageInput, { target: { value: writtenMessage } });

    fireEvent.submit(form);

    expect(
      await screen.findByText(
        "Hubo un inconveniente al enviar tu mensaje. Podés escribirnos a contactofolkode@gmail.com",
      ),
    ).toBeInTheDocument();

    expect(nameInput.value).toBe("María Gómez");
    expect(emailInput.value).toBe("maria@empresa.com");
    expect(messageInput.value).toBe(writtenMessage);
  });
});
