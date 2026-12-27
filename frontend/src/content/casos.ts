// Casos de estudio. Los nombres de los campos anticipan los que tendrá la base cuando se
// carguen desde el admin (docs/diseno/landing-y-casos-de-estudio.md).

export type EstadoDeCaso = 'En producción' | 'En curso' | 'Producto propio'

export interface Captura {
  src: string
  alt: string
  ancho: number
  alto: number
  /** Aclaración visible sobre la tarjeta. */
  rotulo?: string
}

export interface Caso {
  slug: string
  nombre: string
  queEs: string
  problema: string
  estado: EstadoDeCaso
  rol: string
  periodo: string
  stack: string[]
  queHicimos: string[]
  queSigue?: string
  capturas: Captura[]
  enlace?: string
  confidencial?: boolean
}

const panelDeElArcaGym = { src: '/images/casos/el-arca-gym/panel.webp', ancho: 1600, alto: 779 }

export const casos: Caso[] = [
  {
    slug: 'el-arca-gym',
    nombre: 'El Arca Gym',
    queEs: 'Sistema de gestión para un gimnasio',
    problema: 'El gimnasio necesitaba ordenar socios, cobros, asistencia y reservas que antes se manejaban por separado.',
    estado: 'En producción',
    rol: 'Desarrollo full-stack y conducción técnica',
    periodo: '2025 – hoy',
    stack: ['React 19', 'TypeScript', 'Vite', 'Tailwind', 'Node.js', 'Express 5', 'Prisma', 'PostgreSQL', 'Socket.io', 'Docker', 'Nginx'],
    queHicimos: [
      'Socios y membresías con estados de cobro',
      'Control de asistencia por QR con validación por geolocalización',
      'Reservas de turnos',
      'Tienda con control de stock transaccional',
      'Rutinas y planes nutricionales exportables a PDF',
      'Permisos por rol para administración y entrenadores',
    ],
    queSigue: 'Hoy evoluciona a GymFlow, una plataforma para que otros gimnasios la usen con su propia marca.',
    capturas: [{ ...panelDeElArcaGym, alt: 'Panel principal de El Arca Gym con socios activos, morosos y estado de membresías' }],
  },
  {
    slug: 'plataforma-logistica',
    nombre: 'Plataforma de logística',
    queEs: 'Sistema de logística para una empresa de ingeniería en telecomunicaciones',
    problema: 'Una empresa de ingeniería en telecomunicaciones necesitaba una plataforma propia para su operación logística.',
    estado: 'En curso',
    rol: 'Arquitectura, modelo de datos e infraestructura',
    periodo: '2026 – hoy',
    stack: ['Node.js', 'PostgreSQL', 'Almacenamiento S3-compatible', 'Docker'],
    queHicimos: [
      'Arquitectura técnica del sistema',
      'Modelo de datos relacional',
      'Infraestructura con almacenamiento de objetos compatible con S3',
      'Entregas organizadas por sprints',
    ],
    capturas: [],
    confidencial: true,
  },
  {
    slug: 'margenx',
    nombre: 'MargenX',
    queEs: 'Costeo y márgenes para gastronomía',
    problema: 'Cuando sube un insumo, los locales gastronómicos tardan en darse cuenta de que algunas recetas dejaron de ser rentables.',
    estado: 'Producto propio',
    rol: 'Producto de un integrante del equipo',
    periodo: '2026',
    stack: ['React 19', 'Express 5', 'Prisma', 'PostgreSQL', 'n8n', 'Docker'],
    queHicimos: [
      'Recálculo en cascada del costo de cada receta cuando cambia el precio de un insumo',
      'Alertas automáticas por Telegram y correo con n8n',
      'Multiempresa y pensado primero para el celular',
    ],
    capturas: [{ src: '/images/casos/margenx/landing.webp', alt: 'Sitio de MargenX con el panel de márgenes', ancho: 1188, alto: 843 }],
    enlace: 'https://dev.margenx.tech',
  },
  {
    slug: 'gymflow',
    nombre: 'GymFlow',
    queEs: 'Gestión para gimnasios, con la marca de cada uno',
    problema: 'El sistema de El Arca Gym pasa a ser un producto que otros gimnasios usan con su propia marca y con sus datos aislados.',
    estado: 'En curso',
    rol: 'Refactorización a producto multi-gimnasio',
    periodo: '2026 – hoy',
    stack: ['React', 'TypeScript', 'Node.js', 'Express', 'Prisma', 'PostgreSQL', 'Socket.io', 'Docker', 'GitHub Actions'],
    queHicimos: [
      'Aislamiento por gimnasio en todas las tablas, con filtro automático en cada consulta',
      'Marca, reglas y estado de cuota configurables por gimnasio',
      'QR de acceso de cada gimnasio con token firmado',
      'Permisos leídos de la base y un único superadministrador',
      'Verificación de tipos y pruebas contra la base en cada PR',
    ],
    capturas: [{ ...panelDeElArcaGym, rotulo: 'Punto de partida: El Arca Gym', alt: 'Punto de partida: el panel de El Arca Gym sobre el que se construye GymFlow' }],
  },
]

export function buscarCaso(slug: string): Caso | undefined {
  return casos.find((caso) => caso.slug === slug)
}
