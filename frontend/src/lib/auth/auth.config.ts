import type { NextAuthConfig } from "next-auth";
import type { Role } from "@/lib/db/types";
import { puedeAccederAlAdmin, puedeVerRutaAdmin } from "@/lib/auth/permisos";

// This configuration is used in the middleware (Edge Runtime)
// It does NOT include the Prisma adapter since Prisma doesn't work in Edge
export default {
  pages: {
    signIn: "/admin/login",
    error: "/admin/login",
  },
  providers: [], // Providers are added in auth.ts with full config
  callbacks: {
    // El proxy solo usa esta configuración: sin este callback no ve el rol y no puede bloquear a VIEWER.
    session({ session, token }) {
      if (session.user) session.user.role = token.role as Role;
      return session;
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
            return Response.redirect(new URL("/admin", nextUrl));
          }
          return true;
        }
        return false; // Redirect to login
      } else if (isLoginPage && isLoggedIn) {
        // Redirect logged in users away from login page
        return Response.redirect(new URL("/admin", nextUrl));
      }
      return true;
    },
  },
} satisfies NextAuthConfig;
