/// <reference types="node" />
import process from 'process'
import { PrismaClient, ProjectCategory, ProjectStatus, TransactionType, Role } from '@prisma/client'
import bcrypt from 'bcryptjs'

export async function sembrar(
  prisma: PrismaClient,
  env: Record<string, string | undefined> = process.env,
  log: (...args: unknown[]) => void = console.log
) {
  log('🌱 Starting database seed...')

  // La contraseña del admin nunca va en el código: se lee del entorno
  const adminPassword = env.SEED_ADMIN_PASSWORD
  if (!adminPassword) {
    throw new Error('Falta SEED_ADMIN_PASSWORD: definila en backend/.env antes de correr el seed.')
  }

  // Create admin user
  const hashedPassword = await bcrypt.hash(adminPassword, 10)
  
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@folkode.com.ar' },
    update: {},
    create: {
      email: 'admin@folkode.com.ar',
      name: 'Administrador',
      password: hashedPassword,
      role: Role.ADMIN,
    },
  })
  log('✅ Admin user created:', adminUser.email)

  // Los datos de ejemplo usan upsert para que el seed se pueda correr varias veces (#277).
  // Proyectos se identifican por slug; el resto no tiene clave única propia, así que
  // llevan un id fijo con prefijo "seed-". El admin no se actualiza: si ya existe,
  // conserva su contraseña.

  // Create team members
  const teamMembers = [
    {
      id: 'seed-equipo-dario',
      name: 'Darío Sebastián',
      role: 'Lead Developer & Co-Founder',
      bio: 'Desarrollador full-stack con más de 8 años de experiencia. Apasionado por crear soluciones tecnológicas innovadoras.',
      github: 'https://github.com/darioseb',
      linkedin: 'https://linkedin.com/in/darioseb',
      order: 1,
    },
    {
      id: 'seed-equipo-giuliana',
      name: 'Giuliana',
      role: 'Project Manager & Co-Founder',
      bio: 'Gestora de proyectos con experiencia en metodologías ágiles y coordinación de equipos multidisciplinarios.',
      linkedin: 'https://linkedin.com/in/giuliana',
      order: 2,
    },
  ]

  for (const member of teamMembers) {
    await prisma.teamMember.upsert({
      where: { id: member.id },
      update: member,
      create: { ...member, active: true },
    })
  }
  log('✅ Team members created')

  // Create sample clients
  const clients = [
    {
      id: 'seed-cliente-juan',
      name: 'Juan Pérez',
      email: 'juan@empresa.com',
      phone: '+54 9 11 1234-5678',
      company: 'Empresa S.A.',
      website: 'https://empresa.com.ar',
    },
    {
      id: 'seed-cliente-maria',
      name: 'María González',
      email: 'maria@tienda.com',
      phone: '+54 9 11 9876-5432',
      company: 'Mi Tienda Online',
      website: 'https://mitienda.com.ar',
    },
    {
      id: 'seed-cliente-carlos',
      name: 'Carlos Rodríguez',
      email: 'carlos@startup.io',
      phone: '+54 9 11 5555-4444',
      company: 'StartupTech',
    },
  ]

  const createdClients = []
  for (const client of clients) {
    const created = await prisma.client.upsert({
      where: { id: client.id },
      update: client,
      create: client,
    })
    createdClients.push(created)
  }
  log('✅ Sample clients created')

  // Create sample projects
  const projects = [
    {
      title: 'Congreso de Tecnología',
      slug: 'congreso',
      description: 'Sitio web completo para un congreso de tecnología con sistema de registro, información de disertantes, programa del evento y más.',
      shortDesc: 'Plataforma web para congreso de tecnología',
      category: ProjectCategory.WEB,
      status: ProjectStatus.COMPLETED,
      featured: true,
      technologies: JSON.stringify(['Next.js', 'TypeScript', 'Tailwind CSS', 'Prisma', 'PostgreSQL']),
      liveUrl: 'https://congreso.folkode.com.ar',
      clientId: createdClients[0].id,
    },
    {
      title: 'Luminova - Sistema de Gestión',
      slug: 'luminova',
      description: 'Sistema de gestión empresarial completo con módulos de ventas, producción, depósito, compras y administración.',
      shortDesc: 'Sistema de gestión empresarial integral',
      category: ProjectCategory.SOFTWARE,
      status: ProjectStatus.IN_DEVELOPMENT,
      featured: true,
      technologies: JSON.stringify(['React', 'Node.js', 'Express', 'PostgreSQL', 'Redis']),
      clientId: createdClients[1].id,
    },
    {
      title: 'Mi Cocina Sin TACC',
      slug: 'mi-cocina-sin-tacc',
      description: 'E-commerce especializado en productos sin gluten con catálogo de productos, carrito de compras y pasarela de pagos.',
      shortDesc: 'E-commerce de productos sin gluten',
      category: ProjectCategory.ECOMMERCE,
      status: ProjectStatus.COMPLETED,
      featured: false,
      technologies: JSON.stringify(['Next.js', 'Stripe', 'Tailwind CSS', 'MongoDB']),
      liveUrl: 'https://micocinasintacc.com.ar',
      clientId: createdClients[2].id,
    },
    {
      title: 'El Arca Gym',
      slug: 'el-arca-gym',
      description: 'Landing page para gimnasio con información de servicios, horarios, planes y formulario de contacto.',
      shortDesc: 'Landing page para gimnasio',
      category: ProjectCategory.LANDING_PAGE,
      status: ProjectStatus.COMPLETED,
      featured: false,
      technologies: JSON.stringify(['React', 'Tailwind CSS', 'Framer Motion']),
      liveUrl: 'https://elarcagym.com.ar',
    },
    {
      title: 'Radio GO',
      slug: 'radio-go',
      description: 'Plataforma multimedia para emisora de radio con reproductor en vivo, programación, podcasts y sección de noticias.',
      shortDesc: 'Plataforma web para radio online',
      category: ProjectCategory.MULTIMEDIA,
      status: ProjectStatus.MAINTENANCE,
      featured: true,
      technologies: JSON.stringify(['Next.js', 'Socket.io', 'AWS S3', 'FFmpeg']),
      liveUrl: 'https://radiogo.com.ar',
    },
  ]

  for (const project of projects) {
    await prisma.project.upsert({
      where: { slug: project.slug },
      update: project,
      create: project,
    })
  }
  log('✅ Sample projects created')

  // Create sample transactions
  const transactions = [
    {
      id: 'seed-transaccion-1',
      type: TransactionType.INCOME,
      amount: 250000,
      description: 'Pago inicial - Congreso de Tecnología',
      date: new Date('2024-01-15'),
      category: 'Desarrollo web',
      clientId: createdClients[0].id,
    },
    {
      id: 'seed-transaccion-2',
      type: TransactionType.INCOME,
      amount: 180000,
      description: 'Desarrollo Mi Cocina Sin TACC - Fase 1',
      date: new Date('2024-02-01'),
      category: 'Desarrollo web',
      clientId: createdClients[2].id,
    },
    {
      id: 'seed-transaccion-3',
      type: TransactionType.EXPENSE,
      amount: 15000,
      description: 'Hosting y dominio - Vercel',
      date: new Date('2024-02-10'),
      category: 'Hosting',
    },
    {
      id: 'seed-transaccion-4',
      type: TransactionType.INCOME,
      amount: 350000,
      description: 'Sistema Luminova - Anticipo',
      date: new Date('2024-03-01'),
      category: 'Software',
      clientId: createdClients[1].id,
    },
    {
      id: 'seed-transaccion-5',
      type: TransactionType.EXPENSE,
      amount: 8500,
      description: 'Licencia de software - Figma',
      date: new Date('2024-03-05'),
      category: 'Herramientas',
    },
    {
      id: 'seed-transaccion-6',
      type: TransactionType.INCOME,
      amount: 45000,
      description: 'Mantenimiento mensual - Radio GO',
      date: new Date('2024-03-15'),
      category: 'Mantenimiento',
    },
    {
      id: 'seed-transaccion-7',
      type: TransactionType.EXPENSE,
      amount: 25000,
      description: 'Servidor AWS - Marzo',
      date: new Date('2024-03-20'),
      category: 'Hosting',
    },
  ]

  for (const transaction of transactions) {
    await prisma.transaction.upsert({
      where: { id: transaction.id },
      update: transaction,
      create: transaction,
    })
  }
  log('✅ Sample transactions created')

  // Create sample testimonials
  const testimonials = [
    {
      id: 'seed-testimonio-1',
      content: 'Excelente trabajo. El sitio del congreso quedó espectacular y el equipo de Folkode siempre estuvo disponible para cualquier consulta.',
      rating: 5,
      featured: true,
      clientId: createdClients[0].id,
    },
    {
      id: 'seed-testimonio-2',
      content: 'El e-commerce superó nuestras expectativas. Las ventas aumentaron un 40% desde el lanzamiento.',
      rating: 5,
      featured: true,
      clientId: createdClients[2].id,
    },
    {
      id: 'seed-testimonio-3',
      content: 'Profesionales y comprometidos. El sistema de gestión que desarrollaron nos ayudó a optimizar todos nuestros procesos.',
      rating: 5,
      featured: false,
      clientId: createdClients[1].id,
    },
  ]

  for (const testimonial of testimonials) {
    await prisma.testimonial.upsert({
      where: { id: testimonial.id },
      update: testimonial,
      create: testimonial,
    })
  }
  log('✅ Sample testimonials created')

  log('')
  log('🎉 Seed completed successfully!')
  log('')
  log('📧 Admin login credentials:')
  log('   Email: admin@folkode.com.ar')
  log('   Password: la que definiste en SEED_ADMIN_PASSWORD')
  log('')
}
