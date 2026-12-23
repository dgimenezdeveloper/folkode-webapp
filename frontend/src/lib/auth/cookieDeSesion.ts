// Auth.js vuelve a escribir la cookie de sesión en cada lectura. Una respuesta que llegaba
// después del cierre la reponía. La sesión dura lo que dura el token del backend, así que
// no hace falta renovarla: solo el ingreso la escribe, y los borrados se conservan.
const DE_SESION = /^(__Secure-)?authjs\.session-token(\.\d+)?=/
const CON_VALOR = /^[^=]+=[^;]/

export function sinReescribirSesion<T extends Response>(respuesta: T): T {
  const cookies = respuesta.headers.getSetCookie()
  if (!cookies.some((c) => DE_SESION.test(c) && CON_VALOR.test(c))) return respuesta

  respuesta.headers.delete('set-cookie')
  // Next copia acá las cookies que el proxy le pasa a la página.
  respuesta.headers.delete('x-middleware-set-cookie')
  for (const cookie of cookies) {
    if (!DE_SESION.test(cookie)) respuesta.headers.append('set-cookie', cookie)
  }
  return respuesta
}
