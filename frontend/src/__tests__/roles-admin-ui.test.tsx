import React, { Suspense } from "react";
import {
  render,
  screen,
  act,
  waitFor,
  fireEvent,
} from "@testing-library/react";
import AdminLayout from "@/app/admin/Panel";
import { QuickActions } from "@/components/admin/QuickActions";
import NewProjectPage from "@/app/admin/proyectos/nuevo/page";
import EditProjectPage from "@/app/admin/proyectos/[id]/editar/page";
import ProjectDetailPage from "@/app/admin/proyectos/[id]/page";
import ProjectsPage from "@/app/admin/proyectos/page";
import { auth } from "@/lib/auth/auth";
import { clientService } from "@/services/client.service";
import { projectService } from "@/services/project.service";

let rolActual: string | undefined = "ADMIN";
let pathnameActual = "/admin/proyectos";
const mockPush = jest.fn();

jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: jest.fn() }),
  usePathname: () => pathnameActual,
  notFound: jest.fn(),
}));

jest.mock("next/image", () => {
  return function MockImage({
    src,
    alt,
    className,
    width,
    height,
  }: {
    src: string;
    alt: string;
    className?: string;
    width?: number;
    height?: number;
  }) {
    return React.createElement("img", { src, alt, className, width, height });
  };
});

jest.mock("next-auth/react", () => ({
  SessionProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  useSession: () => ({
    data: {
      accessToken: "token-test",
      user: { name: "Tester", email: "t@folkode.com.ar", role: rolActual },
    },
    status: "authenticated",
  }),
  signOut: jest.fn(),
}));

jest.mock("@/lib/auth/auth", () => ({
  auth: jest.fn(),
}));

jest.mock("@/components/admin/Toast", () => ({
  ToastProvider: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
  ),
  useToast: () => ({ success: jest.fn(), error: jest.fn() }),
}));

jest.mock("@/app/admin/proyectos/DeleteProjectButton", () => {
  return function MockDeleteProjectButton({
    projectTitle,
  }: {
    projectTitle: string;
  }) {
    return <button type="button">Eliminar proyecto {projectTitle}</button>;
  };
});

jest.mock("@/services/client.service", () => ({
  clientService: {
    getClients: jest.fn().mockResolvedValue([{ id: "c1", name: "Cliente 1" }]),
  },
}));

jest.mock("@/services/project.service", () => ({
  projectService: {
    getProjects: jest.fn(),
    getProject: jest.fn(),
    updateProject: jest.fn(),
  },
}));

function buscarElemento(
  nodo: React.ReactNode,
  nombre: string,
): React.ReactElement | undefined {
  for (const hijo of React.Children.toArray(nodo)) {
    if (!React.isValidElement<{ children?: React.ReactNode }>(hijo)) continue;
    if (typeof hijo.type === "function" && hijo.type.name === nombre)
      return hijo;
    const dentro = buscarElemento(hijo.props.children, nombre);
    if (dentro) return dentro;
  }
}



describe("Visibilidad de UI según rol (#222)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    rolActual = "ADMIN";
    pathnameActual = "/admin/proyectos";
  });

  it("el menú lateral muestra todo a ADMIN y solo Proyectos a EDITOR (y el logo apunta a su inicio)", () => {
    rolActual = "ADMIN";
    const { rerender } = render(
      <AdminLayout>
        <div>Contenido</div>
      </AdminLayout>,
    );

    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Proyectos")).toBeInTheDocument();
    expect(screen.getByText("Clientes")).toBeInTheDocument();
    expect(screen.getByText("Finanzas")).toBeInTheDocument();
    expect(screen.getByText("Mensajes")).toBeInTheDocument();
    expect(screen.getByText("Configuración")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /folkode admin panel/i }),
    ).toHaveAttribute("href", "/admin");

    rolActual = "EDITOR";
    rerender(
      <AdminLayout>
        <div>Contenido</div>
      </AdminLayout>,
    );

    expect(screen.getByText("Proyectos")).toBeInTheDocument();
    expect(screen.queryByText("Dashboard")).not.toBeInTheDocument();
    expect(screen.queryByText("Clientes")).not.toBeInTheDocument();
    expect(screen.queryByText("Finanzas")).not.toBeInTheDocument();
    expect(screen.queryByText("Mensajes")).not.toBeInTheDocument();
    expect(screen.queryByText("Configuración")).not.toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /folkode admin panel/i }),
    ).toHaveAttribute("href", "/admin/proyectos");
  });

  it("QuickActions oculta clientes, finanzas y mensajes para EDITOR", () => {
    render(<QuickActions role="EDITOR" />);

    expect(
      screen.getByRole("link", { name: "Nuevo Proyecto" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Nuevo Cliente" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Nueva Transacción" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Ver Mensajes" }),
    ).not.toBeInTheDocument();
  });

  it("QuickActions sin rol no ofrece ninguna acción", () => {
    render(<QuickActions />);

    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("Nuevo Proyecto oculta el selector de cliente y no llama a getClients cuando es EDITOR", () => {
    rolActual = "EDITOR";
    render(<NewProjectPage />);

    expect(clientService.getClients).not.toHaveBeenCalled();
    expect(screen.queryByLabelText(/^cliente$/i)).not.toBeInTheDocument();
  });

  it("Editar Proyecto como EDITOR no llama a getClients, oculta el selector y no envía clientId en el PUT", async () => {
    rolActual = "EDITOR";
    (projectService.getProject as jest.Mock).mockResolvedValue({
      id: "p1",
      title: "Proyecto",
      slug: "proyecto",
      description: "Descripción",
      shortDesc: null,
      category: "WEB",
      status: "COMPLETED",
      featured: false,
      demoUrl: null,
      liveUrl: null,
      githubUrl: null,
      clientId: "c1",
      technologies: [],
      images: [],
      sections: [],
    });
    (projectService.updateProject as jest.Mock).mockResolvedValue({ id: "p1" });

    await act(async () => {
      render(
        <Suspense fallback={null}>
          <EditProjectPage params={Promise.resolve({ id: "p1" })} />
        </Suspense>,
      );
    });

    const titulo = await screen.findByLabelText(/título del proyecto/i);
    expect(clientService.getClients).not.toHaveBeenCalled();
    expect(screen.queryByLabelText(/^cliente$/i)).not.toBeInTheDocument();

    fireEvent.submit(titulo.closest("form")!);

    await waitFor(() =>
      expect(projectService.updateProject).toHaveBeenCalledTimes(1),
    );
    const payload = (projectService.updateProject as jest.Mock).mock
      .calls[0][1];
    expect(payload).not.toHaveProperty("clientId");
  });

  it("Detalle de Proyecto oculta eliminar, enlace al cliente y transacciones para EDITOR, pero los muestra para ADMIN", async () => {
    (projectService.getProject as jest.Mock).mockResolvedValue({
      id: "p1",
      title: "Proyecto Uno",
      slug: "proyecto-uno",
      description: "Descripción del proyecto",
      shortDesc: "Resumen",
      category: "WEB",
      status: "COMPLETED",
      featured: false,
      liveUrl: null,
      demoUrl: null,
      githubUrl: null,
      technologies: [],
      images: [],
      sections: [],
      client: { id: "c1", name: "Cliente S.A." },
      transactions: [
        {
          id: "t1",
          description: "Anticipo",
          amount: 10000,
          type: "INCOME",
          date: "2026-01-10T00:00:00Z",
        },
      ],
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-02T00:00:00Z",
    });
    (auth as jest.Mock).mockResolvedValue({
      accessToken: "t",
      user: { role: "EDITOR" },
    });
    const uiEditor = await ProjectDetailPage({
      params: Promise.resolve({ id: "p1" }),
    });
    const { unmount } = render(uiEditor);

    expect(
      screen.queryByRole("button", { name: /eliminar proyecto/i }),
    ).not.toBeInTheDocument();
    expect(screen.getByText("Cliente S.A.")).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Cliente S.A." }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText("Transacciones")).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /ver todas las transacciones/i }),
    ).not.toBeInTheDocument();
    unmount();
    (auth as jest.Mock).mockResolvedValue({
      accessToken: "t",
      user: { role: "ADMIN" },
    });
    const uiAdmin = await ProjectDetailPage({
      params: Promise.resolve({ id: "p1" }),
    });
    render(uiAdmin);

    expect(
      screen.getByRole("button", { name: /eliminar proyecto/i }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cliente S.A." })).toHaveAttribute(
      "href",
      "/admin/clientes/c1",
    );
    expect(screen.getByText("Transacciones")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /ver todas las transacciones/i }),
    ).toHaveAttribute("href", "/admin/finanzas?projectId=p1");
  });

  it("Listado de Proyectos oculta el botón de eliminar para EDITOR y lo muestra para ADMIN", async () => {
    (projectService.getProjects as jest.Mock).mockResolvedValue({
      data: [
        {
          id: "p1",
          title: "Proyecto Uno",
          slug: "proyecto-uno",
          description: "Descripción",
          shortDesc: "Resumen",
          category: "WEB",
          status: "COMPLETED",
          featured: false,
          liveUrl: "https://ejemplo.com",
          technologies: [],
          images: [],
          client: { id: "c1", name: "Cliente S.A." },
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-02T00:00:00Z",
        },
      ],
      pagination: { total: 1, page: 1, limit: 8, totalPages: 1 },
    });

    (auth as jest.Mock).mockResolvedValue({
      accessToken: "t",
      user: { role: "EDITOR" },
    });
    const paginaEditor = await ProjectsPage({
      searchParams: Promise.resolve({}),
    });
    const tablaEditor = buscarElemento(paginaEditor, "ProjectsTable")!;
    const uiEditor = await (
      tablaEditor.type as (p: unknown) => Promise<React.ReactElement>
    )(tablaEditor.props);
    const { unmount } = render(uiEditor);

    expect(screen.getAllByText("Proyecto Uno").length).toBeGreaterThan(0);
    expect(
      screen.queryByRole("button", { name: /eliminar proyecto/i }),
    ).not.toBeInTheDocument();
    unmount();

    (auth as jest.Mock).mockResolvedValue({
      accessToken: "t",
      user: { role: "ADMIN" },
    });
    const paginaAdmin = await ProjectsPage({
      searchParams: Promise.resolve({}),
    });
    const tablaAdmin = buscarElemento(paginaAdmin, "ProjectsTable")!;
    const uiAdmin = await (
      tablaAdmin.type as (p: unknown) => Promise<React.ReactElement>
    )(tablaAdmin.props);
    render(uiAdmin);

    // Desktop inline, menú <details> de escritorio y tarjeta móvil.
    expect(
      screen.getAllByRole("button", { name: /eliminar proyecto/i }),
    ).toHaveLength(3);
  });
});