import { logger } from '../lib/logger.js';

// Aviso de mensajes nuevos con la API HTTP de Brevo (#314). No se usa SMTP porque Render
// bloquea esos puertos en el plan gratuito.
const URL_DE_BREVO = 'https://api.brevo.com/v3/smtp/email';
const REMITENTE_POR_DEFECTO = 'contacto@folkode.com.ar';
const ESPERA_MS = 10_000;
const LARGO_DE_NOMBRE = 70; // tope de Brevo para el nombre del Reply-To
const OBLIGATORIAS = ['BREVO_API_KEY', 'CONTACT_NOTIFY_TO', 'PANEL_URL'];

const faltantes = () => OBLIGATORIAS.filter((variable) => !process.env[variable]?.trim());

export function avisarSiFaltaConfiguracion() {
  const faltan = faltantes();
  if (faltan.length > 0) {
    logger.warn({ faltan }, 'Aviso por correo desactivado: los mensajes de contacto solo se guardan');
  }
}

// Para las cabeceras y los datos de una línea: sin saltos de línea ni otros caracteres de control.
const enUnaLinea = (valor) => valor.replace(/[\p{Cc}\u2028\u2029]+/gu, ' ').trim();

const ENTIDADES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escaparHtml = (valor) =>
  valor.replace(/[&<>"']/g, (caracter) => ENTIDADES[caracter]).replace(/\r?\n/g, '<br>');

function armarCorreo({ id, name, email, phone, company, message }) {
  const nombre = enUnaLinea(name);
  // Brevo además interpreta mal las comas junto a letras con tilde. Se recorta por caracteres
  // para no partir un emoji.
  const nombreDeRespuesta = Array.from(nombre.replaceAll(',', ' ')).slice(0, LARGO_DE_NOMBRE).join('').trim();
  const enlace = `${process.env.PANEL_URL.trim().replace(/\/+$/, '')}/admin/mensajes/${encodeURIComponent(id)}`;
  const campos = [
    ['Nombre', nombre],
    ['Email', email],
    ['Teléfono', enUnaLinea(phone || 'No informado')],
    ['Empresa', enUnaLinea(company || 'No informada')],
    ['Mensaje', message],
  ];

  return {
    sender: { email: process.env.CONTACT_NOTIFY_FROM?.trim() || REMITENTE_POR_DEFECTO, name: 'Folkode' },
    to: [{ email: process.env.CONTACT_NOTIFY_TO.trim() }],
    replyTo: { email, ...(nombreDeRespuesta && { name: nombreDeRespuesta }) },
    subject: `Nueva consulta de ${nombre}`,
    textContent: `${campos.map(([rotulo, valor]) => `${rotulo}: ${valor}`).join('\n')}\n\nVer en el panel: ${enlace}`,
    htmlContent: `${campos
      .map(([rotulo, valor]) => `<p><strong>${rotulo}:</strong> ${escaparHtml(valor)}</p>`)
      .join('')}<p><a href="${escaparHtml(enlace)}">Ver en el panel</a></p>`,
  };
}

// Nunca rechaza: el mensaje ya está guardado y quien escribió no depende del correo.
// Al log van solo el id y el tipo de falla; el error y la respuesta pueden traer datos personales.
export async function avisarMensajeNuevo(mensaje) {
  if (faltantes().length > 0) return;

  try {
    const res = await fetch(URL_DE_BREVO, {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY.trim(), 'content-type': 'application/json' },
      body: JSON.stringify(armarCorreo(mensaje)),
      signal: AbortSignal.timeout(ESPERA_MS),
    });
    if (!res.ok) {
      logger.error({ mensajeId: mensaje.id, status: res.status }, 'El proveedor rechazó el aviso de contacto');
    }
  } catch (error) {
    logger.error({ mensajeId: mensaje.id, motivo: error.name }, 'No se pudo enviar el aviso de contacto');
  }
}
