import type { NextAuthConfig } from "next-auth";
import type { Role } from "@/lib/db/types";
import { puedeAccederAlAdmin, puedeVerRutaAdmin } from "@/lib/auth/permisos";
import { DURACION_SESION, tokenVencido } from "./vencimiento";

// This configuration is used in the middleware (Edge Runtime)
// It does NOT include the Prisma adapter since Prisma doesn't work in Edge
export default {
  pages: {
    signIn: "/admin/login",
    error: "/admin/login",
  },
  session: { strategy: "jwt", maxAge: DURACION_SESION },
  providers: [], // Providers are added in auth.ts with full config
  callbacks: {
    // Estos dos callbacks los usan también el proxy y auth.ts.
    jwt({ token, user }) {
      if (user) {
        token.role = user.role;
        token.id = user.id;
        token.accessToken = user.accessToken;
      }
      // Una cookie anterior a este cambio puede durar más que el token: al vencer este, se cierra la sesión.
      return tokenVencido(token.accessToken) ? null : token;
    },
    session({ session, token }) {
      if (session.user) {
        session.user.role = token.role as Role;
        session.user.id = token.id as string;
      }
      return Object.assign(session, {
        accessToken: token.accessToken as string | undefined,
      });
    },
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const isAdminRoute = nextUrl.pathname.startsWith("/admin");
      const isLoginPage = nextUrl.pathname === "/admin/login";

      if (isAdminRoute && !isLoginPage) {
        if (isLoggedIn) {
          const role = auth?.user?.role;
          if (!puedeAccederAlAdmin(role)) {
            return Response.redirect(new URL("/", nextUrl));
          }
          if (!puedeVerRutaAdmin(nextUrl.pathname, role)) {
            const destino = role === "EDITOR" ? "/admin/proyectos" : "/admin";
            return Response.redirect(new URL(destino, nextUrl));
          }
          return true;
        }
        return false; // Redirect to login
      } else if (
        isLoginPage &&
        isLoggedIn &&
        puedeAccederAlAdmin(auth?.user?.role) &&
        nextUrl.searchParams.get("error") !== "SesionVencida"
      ) {
        // Si el cierre falló, redirigir desde el aviso haría un bucle.
        // A VIEWER no se lo redirige: /admin lo saca a "/" y no podría cambiar de usuario.
        const destino =
          auth?.user?.role === "EDITOR" ? "/admin/proyectos" : "/admin";
        return Response.redirect(new URL(destino, nextUrl));
      }
      return true;
    },
  },
} satisfies NextAuthConfig;
