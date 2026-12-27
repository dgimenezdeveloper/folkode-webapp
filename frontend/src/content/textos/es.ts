import { EMAIL_DE_CONTACTO } from '@/lib/contacto'

export const es = {
  seo: {
    sitio: {
      titulo: 'Folkode | Software Factory Colaborativa Argentina',
      descripcion:
        'Software factory colaborativa argentina. Desarrollamos aplicaciones web, plataformas de gestión, e-commerce y automatizaciones a la medida de tu proyecto.',
    },
    inicio: {
      titulo: 'Folkode | Software Factory Colaborativa Argentina',
      descripcion:
        'Software factory colaborativa argentina: desarrollamos aplicaciones web, plataformas de gestión, e-commerce y automatizaciones a la medida de tu proyecto.',
    },
    nosotros: {
      titulo: 'Sobre nosotros e historia',
      descripcion:
        'Conocé la historia de Folkode, un equipo nacido del trabajo colectivo universitario, el equipo, el significado de nuestro nombre y la simbología de la Cruz Pampa.',
    },
    proyectos: {
      titulo: 'Proyectos y casos de estudio',
      descripcion:
        'Proyectos de Folkode: sitios institucionales, software de gestión, plataformas y e-commerce, desarrollados para clientes y como productos propios.',
    },
  },
  nav: {
    inicio: 'Inicio',
    servicios: 'Servicios',
    proyectos: 'Proyectos',
    comoTrabajamos: 'Cómo trabajamos',
    historia: 'Historia',
    contacto: 'Contacto',
    cta: 'Contanos tu proyecto',
    abrir: 'Abrir menú',
    cerrar: 'Cerrar menú',
    logo: 'Logo de Folkode',
    otroIdioma: 'View in English',
  },
  hero: {
    antetitulo: 'Software Factory Colaborativa · Argentina',
    titulo: 'Desarrollamos soluciones de software a la medida de tu proyecto',
    bajada:
      'Acompañamos a empresas y emprendedores en la creación de aplicaciones web, plataformas de gestión y automatizaciones con código limpio, arquitectura escalable y comunicación directa.',
    cta: 'Contanos tu proyecto',
    verCasos: 'Ver casos de estudio',
    pilares: ['100% Código a medida', 'Metodología ágil sin burocracia', 'Soporte y evolución continua'],
  },
  casos: {
    titulo: 'Casos de estudio',
    verTodos: 'Ver todos los proyectos',
    verCaso: (nombre: string) => `Ver el caso de ${nombre}`,
  },
  servicios: {
    antetitulo: 'Servicios',
    titulo: 'Qué hacemos',
    bajada: 'Combinamos visión técnica y pragmatismo de negocio para construir herramientas digitales que resuelven problemas concretos.',
    lista: [
      { titulo: 'Desarrollo Web & Plataformas', detalle: 'Aplicaciones web modernas, intuitivas y optimizadas para conversión desarrolladas con React, Next.js y TypeScript.' },
      { titulo: 'Sistemas de Gestión (ERP / CRM)', detalle: 'Automatización de flujos de trabajo, control de stock, facturación y paneles operativos diseñados para tu dinámica diaria.' },
      { titulo: 'E-commerce & Transacciones', detalle: 'Tiendas online de alto rendimiento con pasarelas de pago integradas, gestión de pedidos y sincronización de inventario.' },
      { titulo: 'Integraciones & Automatización', detalle: 'Conexión segura entre sistemas mediante APIs REST, sincronización de bases de datos y modernización de herramientas legadas.' },
    ],
  },
  metodo: {
    antetitulo: 'Metodología',
    titulo: 'Cómo trabajamos',
    bajada: 'Procesos transparentes, comunicación directa sin intermediarios y un compromiso estricto con el resultado final.',
    pasos: [
      { titulo: 'Diagnóstico & Alcance', detalle: 'Profundizamos en tus objetivos y necesidades operativas para estructurar una propuesta clara con entregables y plazos viables.' },
      { titulo: 'Diseño & Arquitectura', detalle: 'Definimos interfaces accesibles y una base técnica escalable con buenas prácticas, garantizando seguridad y rendimiento.' },
      { titulo: 'Desarrollo en Sprints', detalle: 'Programamos en ciclos ágiles e iterativos. Mostramos avances periódicos para validar cada funcionalidad con vos.' },
      { titulo: 'Despliegue & Soporte', detalle: 'Configuramos el entorno productivo, verificamos la estabilidad del sistema y acompañamos la evolución técnica del producto.' },
    ],
  },
  contacto: {
    antetitulo: 'Conversemos',
    titulo: 'Contacto',
    bajada: '¿Tenés una idea, un requerimiento específico o un sistema que necesitás modernizar? Escribinos y coordinemos una llamada técnica.',
    correo: 'Correo electrónico',
    horario: 'Atención de consultas comerciales y técnicas de lunes a viernes.',
    campos: {
      nombre: 'Nombre completo',
      correo: 'Correo electrónico',
      telefono: 'Teléfono',
      empresa: 'Empresa',
      mensaje: 'Mensaje o detalles del proyecto',
      sitio: 'Sitio web',
    },
    ejemplos: { nombre: 'Tu nombre', correo: 'nombre@empresa.com', empresa: 'Nombre de tu empresa', mensaje: 'Contanos qué necesitás construir o resolver...' },
    validacion: {
      nombreCorto: 'El nombre debe tener al menos 2 caracteres',
      nombreLargo: 'El nombre es demasiado largo',
      correoInvalido: 'Ingresá un correo electrónico válido',
      correoLargo: 'El correo es demasiado largo',
      telefonoLargo: 'El teléfono es demasiado largo',
      empresaLarga: 'La empresa es demasiado larga',
      mensajeCorto: 'El mensaje debe tener al menos 10 caracteres',
      mensajeLargo: 'El mensaje es demasiado largo',
      revisar: 'Revisá este campo',
    },
    enviar: 'Enviar consulta',
    enviando: 'Enviando consulta...',
    enviado: 'Mensaje enviado correctamente. Te responderemos a la brevedad.',
    error: `Hubo un inconveniente al enviar tu mensaje. Podés escribirnos a ${EMAIL_DE_CONTACTO}`,
    demasiados: 'Demasiados mensajes en poco tiempo. Probá de nuevo más tarde.',
  },
  pie: {
    logo: 'Logo de Folkode',
    lema: 'Software factory colaborativa argentina. Desarrollamos soluciones digitales a medida con foco en arquitectura escalable y comunicación directa.',
    navegacion: 'Navegación',
    historia: 'Historia institucional',
    canales: 'Canales',
    derechos: 'Todos los derechos reservados.',
    hecho: 'Hecho en Argentina · Software colaborativo',
  },
  volverAlInicio: 'Volver al inicio',
  nosotros: {
    antetitulo: 'Identidad Folkode',
    titulo: 'Nuestra Historia & Cultura',
    bajada: 'Un proyecto nacido del trabajo colectivo universitario para transformar necesidades complejas en soluciones digitales transparentes y confiables.',
    origen: {
      titulo: 'El Origen',
      parrafos: [
        'Durante principios de julio de 2025, lo que al principio eran charlas sueltas entre cursadas universitarias, mateadas improvisadas y noches de programación en Discord se fue transformando en una idea compartida.',
        'Éramos compañeros con habilidades complementarias —diseño UX/UI, programación frontend, desarrollo backend y arquitectura de software— con una convicción común: queríamos trabajar de forma colaborativa, sin estructuras rígidas, creando soluciones para problemas reales.',
      ],
      hitos: [
        { titulo: 'Mate & Code', detalle: 'Cultura horizontal' },
        { titulo: '21 de Julio de 2025', detalle: 'Reunión fundacional' },
        { titulo: 'Colaboración', detalle: 'Propósito común' },
      ],
    },
    nombre: {
      titulo: 'Nuestro Nombre',
      fol: { titulo: '«Fol» (Folclore)', detalle: 'Evoca la riqueza cultural, la diversidad y las raíces que atraviesan nuestra identidad. Es el reflejo de las historias, saberes y tradiciones que nos conectan con nuestra tierra y con las personas.' },
      kode: { titulo: '«Kode» (Code)', detalle: 'El lenguaje universal de la tecnología y la innovación: la herramienta con la que transformamos ideas en soluciones digitales confiables, ordenadas y de alto impacto.' },
    },
    cruz: {
      titulo: 'Simbología: La Cruz Pampa',
      detalle: 'Es un motivo decorativo ancestral originario de la región pampeana y patagónica de Argentina, presente en la cultura mapuche y tehuelche. Históricamente conocida como la «Guarda del Cacique», simboliza liderazgo, jerarquía comunitaria y conexión territorial.',
      geometria: { titulo: 'Cosmovisión y Geometría', detalle: 'Los rombos y su simetría representan los puntos cardinales y la unión de la comunidad a través del equilibrio.' },
      colores: {
        titulo: 'Colores de Identidad',
        verde: { nombre: 'Verde Folkode (#a3b18a):', detalle: 'Crecimiento, sostenibilidad y evolución técnica.' },
        azul: { nombre: 'Azul Petrolito (#003d5b):', detalle: 'Confianza, solidez y visión de futuro.' },
      },
    },
    cta: 'Conversemos sobre tu proyecto',
  },
  equipo: {
    antetitulo: 'El Equipo',
    titulo: 'Quiénes hacemos Folkode',
    bajada: 'Desarrolladores, diseñadores y arquitectos con pasión por la excelencia técnica y el trabajo colaborativo.',
    de: (red: string, nombre: string) => `${red} de ${nombre}`,
  },
  proyectos: {
    antetitulo: 'Portafolio',
    titulo: 'Proyectos',
    bajada: 'Explorá las soluciones digitales y sistemas que desarrollamos, a medida y propios.',
    mas: 'Más proyectos',
    visitar: 'Visitar sitio',
    visitarDe: (nombre: string) => `Visitar sitio de ${nombre}`,
  },
  caso: {
    volver: 'Volver a proyectos',
    confidencial: 'Proyecto bajo acuerdo de confidencialidad: no publicamos el nombre del cliente ni capturas.',
    verSitio: 'Ver sitio',
    estado: 'Estado',
    rol: 'Rol',
    periodo: 'Período',
    tecnologias: 'Tecnologías',
    queHicimos: 'Qué hicimos',
    queSigue: 'Qué sigue',
    esquema: 'Esquema general de la solución',
    piezas: ['Equipo del cliente', 'Aplicación web', 'API', 'Base de datos'],
    leyenda: 'Esquema general: el equipo del cliente usa la aplicación web, que se comunica con una API y su base de datos.',
    pregunta: '¿Necesitás algo parecido?',
    cta: 'Contanos tu proyecto',
    siguiente: 'Siguiente caso',
  },
  noEncontrada: {
    pestana: 'Página no encontrada',
    titulo: 'No encontramos esta página',
    detalle: 'Puede que la dirección esté mal escrita o que la página ya no exista.',
    volver: 'Volver al inicio',
  },
  error: {
    titulo: 'Algo salió mal',
    detalle: 'No pudimos mostrar esta página. Probá de nuevo en un momento.',
    reintentar: 'Reintentar',
  },
}

export type Textos = typeof es
