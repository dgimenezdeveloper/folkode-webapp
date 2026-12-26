let cerrando = false

// Solo para el navegador: un componente de servidor no puede borrar la cookie.
export async function cerrarSesionVencida() {
  // Varios pedidos pueden fallar a la vez.
  if (cerrando) return
  cerrando = true
  try {
    // Importación diferida: services/api.ts también se carga en el servidor.
    const { signOut } = await import('next-auth/react')
    await signOut({ callbackUrl: '/admin/login?error=SesionVencida' })
  } catch (error) {
    cerrando = false
    console.error('Error al cerrar la sesión vencida:', error)
  }
}
