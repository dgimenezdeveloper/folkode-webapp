import type { Locale } from '@/i18n/rutas'

// Casos de estudio. Los nombres de los campos anticipan los que tendrá la base cuando se
// carguen desde el admin (docs/diseno/landing-y-casos-de-estudio.md).

export type EstadoDeCaso = 'En producción' | 'En curso' | 'Producto propio' | 'In production' | 'In progress' | 'Own product'

export interface Captura {
  src: string
  alt: string
  ancho: number
  alto: number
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

const casosEnEspanol: Caso[] = [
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
    capturas: [{ src: '/images/casos/el-arca-gym/panel.webp', alt: 'Panel principal de El Arca Gym con socios activos, morosos y estado de membresías', ancho: 1600, alto: 779 }],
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
    capturas: [{ src: '/images/casos/gymflow/login.webp', alt: 'Pantalla de inicio de sesión de GymFlow', ancho: 1600, alto: 800 }],
  },
]

// Inglés: solo los textos. Slug, imágenes, enlace y tecnologías salen de la versión en español.
type TextosDeCaso = Pick<Caso, 'nombre' | 'queEs' | 'problema' | 'estado' | 'rol' | 'periodo' | 'queHicimos' | 'queSigue'> & {
  alts: string[]
  stack?: string[]
}

const casosEnIngles: Record<string, TextosDeCaso> = {
  'el-arca-gym': {
    nombre: 'El Arca Gym',
    queEs: 'Management system for a gym',
    problema: 'The gym needed to organize members, payments, attendance and bookings that were being handled separately.',
    estado: 'In production',
    rol: 'Full-stack development and technical leadership',
    periodo: '2025 – present',
    queHicimos: [
      'Members and memberships with payment status',
      'QR attendance tracking with geolocation validation',
      'Time slot bookings',
      'Store with transactional stock control',
      'Workout and nutrition plans exportable to PDF',
      'Role-based permissions for admins and trainers',
    ],
    queSigue: 'It is now evolving into GymFlow, a platform other gyms can use under their own brand.',
    alts: ['El Arca Gym dashboard showing active members, overdue payments and membership status'],
  },
  'plataforma-logistica': {
    nombre: 'Logistics platform',
    queEs: 'Logistics system for a telecommunications engineering company',
    problema: 'A telecommunications engineering company needed its own platform to run its logistics.',
    estado: 'In progress',
    rol: 'Architecture, data model and infrastructure',
    periodo: '2026 – present',
    stack: ['Node.js', 'PostgreSQL', 'S3-compatible storage', 'Docker'],
    queHicimos: [
      'Technical architecture of the system',
      'Relational data model',
      'Infrastructure with S3-compatible object storage',
      'Delivery organized in sprints',
    ],
    alts: [],
  },
  margenx: {
    nombre: 'MargenX',
    queEs: 'Costing and margins for food businesses',
    problema: 'When an ingredient gets more expensive, food businesses are slow to notice that some recipes stopped being profitable.',
    estado: 'Own product',
    rol: 'A product by one of our team members',
    periodo: '2026',
    queHicimos: [
      'Cascading recalculation of every recipe cost when an ingredient price changes',
      'Automatic alerts by Telegram and email with n8n',
      'Multi-company and designed for mobile first',
    ],
    alts: ['MargenX website with the margin dashboard'],
  },
  gymflow: {
    nombre: 'GymFlow',
    queEs: 'Gym management, under each gym’s own brand',
    problema: 'The El Arca Gym system is becoming a product other gyms use under their own brand, with their data isolated.',
    estado: 'In progress',
    rol: 'Refactoring into a multi-gym product',
    periodo: '2026 – present',
    queHicimos: [
      'Per-gym isolation on every table, with automatic filtering in every query',
      'Brand, rules and subscription status configurable per gym',
      'Access QR for each gym with a signed token',
      'Permissions read from the database and a single super admin',
      'Type checking and database tests on every pull request',
    ],
    alts: ['GymFlow sign-in screen'],
  },
}

export function casosEn(locale: Locale): Caso[] {
  if (locale === 'es') return casosEnEspanol
  return casosEnEspanol.map((caso) => {
    const { alts, stack, ...texto } = casosEnIngles[caso.slug]
    return {
      ...caso,
      ...texto,
      stack: stack ?? caso.stack,
      capturas: caso.capturas.map((captura, indice) => ({ ...captura, alt: alts[indice] })),
    }
  })
}

export const casos = casosEnEspanol

export function buscarCaso(slug: string, locale: Locale = 'es'): Caso | undefined {
  return casosEn(locale).find((caso) => caso.slug === slug)
}
