/// <reference types="node" />
import process from 'process'
import { PrismaClient, ProjectCategory, ProjectStatus, TransactionType, Role, MessageStatus } from '@prisma/client'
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
      firstName: 'Administrador',
      lastName: '',
      password: hashedPassword,
      role: Role.ADMIN,
      active: true,
    },
  })
  log('✅ Admin user created:', adminUser.email)

  // Usuarios para probar los permisos. Llevan otra contraseña: compartir la del
  // usuario VIEWER no tiene que dar acceso de ADMIN.
  const rolesPassword = env.SEED_ROLES_PASSWORD
  if (rolesPassword) {
    const password = await bcrypt.hash(rolesPassword, 10)
    for (const [role, firstName, lastName] of [
      [Role.EDITOR, 'Editora', 'de prueba'],
      [Role.VIEWER, 'Lector', 'de prueba'],
    ] as const) {
      const email = `${role.toLowerCase()}@example.com`
      await prisma.user.upsert({
        where: { email },
        update: {},
        create: { email, firstName, lastName, password, role, active: true },
      })
    }
    log('✅ EDITOR and VIEWER users created')
  } else {
    log('ℹ️  Sin SEED_ROLES_PASSWORD: no se crean los usuarios EDITOR y VIEWER.')
  }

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
      firstName: 'Juan',
      lastName: 'Pérez',
      email: 'juan@empresa.com',
      phone: '+54 9 11 1234-5678',
      company: 'Empresa S.A.',
      website: 'https://empresa.com.ar',
    },
    {
      id: 'seed-cliente-maria',
      name: 'María González',
      firstName: 'María',
      lastName: 'González',
      email: 'maria@tienda.com',
      phone: '+54 9 11 9876-5432',
      company: 'Mi Tienda Online',
      website: 'https://mitienda.com.ar',
    },
    {
      id: 'seed-cliente-carlos',
      name: 'Carlos Rodríguez',
      firstName: 'Carlos',
      lastName: 'Rodríguez',
      email: 'carlos@startup.io',
      phone: '+54 9 11 5555-4444',
      company: 'StartupTech',
    },
    // Sin proyectos: uno se puede borrar y al otro lo frena su testimonio.
    {
      id: 'seed-cliente-borrable',
      name: 'Cliente sin relaciones',
      firstName: 'Cliente',
      lastName: 'sin relaciones',
    },
    {
      id: 'seed-cliente-testimonio',
      name: 'Laura Fernández',
      firstName: 'Laura',
      lastName: 'Fernández',
      email: 'laura@example.com',
      company: 'Estudio Fernández',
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
    // El orden importa: el panel lista por última modificación y muestra 8 por página.
    // El primero que se siembra queda fuera de la primera página.
    {
      title: 'Feria Barrial',
      slug: 'feria-barrial',
      description: 'Landing page de ejemplo para una feria de emprendedores.',
      category: ProjectCategory.LANDING_PAGE,
      status: ProjectStatus.COMPLETED,
      technologies: ['Astro'],
    },
    {
      title: 'Luminova - Sistema de Gestión',
      slug: 'luminova',
      description: 'Sistema de gestión empresarial completo con módulos de ventas, producción, depósito, compras y administración.',
      shortDesc: 'Sistema de gestión empresarial integral',
      category: ProjectCategory.SOFTWARE,
      status: ProjectStatus.IN_DEVELOPMENT,
      featured: true,
      technologies: ['React', 'Node.js', 'Express', 'PostgreSQL', 'Redis'],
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
      technologies: ['Next.js', 'Stripe', 'Tailwind CSS', 'MongoDB'],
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
      technologies: ['React', 'Tailwind CSS', 'Framer Motion'],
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
      technologies: ['Next.js', 'Socket.io', 'AWS S3', 'FFmpeg'],
      liveUrl: 'https://radiogo.com.ar',
    },
    {
      title: 'Estudio Contable Río',
      slug: 'estudio-contable-rio',
      description: 'Sitio corporativo de ejemplo con presentación del estudio y sus servicios.',
      category: ProjectCategory.CORPORATIVO,
      status: ProjectStatus.PAUSED,
      technologies: ['Next.js', 'Tailwind CSS'],
      clientId: createdClients[0].id,
    },
    // Solo los campos obligatorios.
    {
      title: 'Proyecto mínimo',
      slug: 'proyecto-minimo',
      description: 'Proyecto de ejemplo sin cliente, enlaces ni tecnologías.',
      category: ProjectCategory.WEB,
      status: ProjectStatus.IN_DEVELOPMENT,
    },
    {
      title: 'Turnos Salud',
      slug: 'turnos-salud',
      description: 'Sistema de ejemplo para reservar turnos médicos.',
      category: ProjectCategory.SOFTWARE,
      status: ProjectStatus.COMPLETED,
      technologies: ['React', 'Node.js'],
    },
    // Va al final para que quede primero en el listado: es el que tiene imágenes y secciones.
    {
      title: 'Congreso de Tecnología',
      slug: 'congreso',
      description: 'Sitio web completo para un congreso de tecnología con sistema de registro, información de disertantes, programa del evento y más.',
      shortDesc: 'Plataforma web para congreso de tecnología',
      category: ProjectCategory.WEB,
      status: ProjectStatus.COMPLETED,
      featured: true,
      technologies: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Prisma', 'PostgreSQL'],
      liveUrl: 'https://congreso.folkode.com.ar',
      clientId: createdClients[0].id,
    },
  ]

  const projectIds: Record<string, string> = {}
  for (const project of projects) {
    const { id } = await prisma.project.upsert({
      where: { slug: project.slug },
      update: project,
      create: project,
    })
    projectIds[project.slug] = id
  }
  log('✅ Sample projects created')

  // Imágenes y secciones de ejemplo. Se borran y se vuelven a crear porque al
  // editar un proyecto en el panel cambian sus id.
  const conDetalle = projectIds['congreso']
  const imagen = (texto: string) => `https://placehold.co/1200x800/png?text=${texto}`
  await prisma.projectImage.deleteMany({ where: { projectId: { in: [conDetalle] } } })
  await prisma.projectSection.deleteMany({ where: { projectId: { in: [conDetalle] } } })
  for (const [order, texto] of ['Portada', 'Programa', 'Registro'].entries()) {
    await prisma.projectImage.create({
      data: { url: imagen(texto), alt: `Congreso de Tecnología: ${texto}`, order, projectId: conDetalle },
    })
  }
  const sections = [
    { key: 'inicio', title: 'Inicio', description: 'Presentación del congreso y acceso al registro.', images: [imagen('Inicio')] },
    { key: 'disertantes', title: 'Disertantes', description: 'Listado de disertantes con su biografía.', images: [] },
  ]
  for (const [order, section] of sections.entries()) {
    await prisma.projectSection.create({ data: { ...section, order, projectId: conDetalle } })
  }
  log('✅ Sample images and sections created')

  // Create sample transactions
  const transactions = [
    {
      id: 'seed-transaccion-1',
      type: TransactionType.INCOME,
      amount: 250000,
      description: 'Pago inicial - Congreso de Tecnología',
      projectId: projectIds['congreso'],
      date: new Date('2024-01-15'),
      category: 'Desarrollo web',
      clientId: createdClients[0].id,
    },
    {
      id: 'seed-transaccion-2',
      type: TransactionType.INCOME,
      amount: 180000,
      description: 'Desarrollo Mi Cocina Sin TACC - Fase 1',
      projectId: projectIds['mi-cocina-sin-tacc'],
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
      projectId: projectIds['luminova'],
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
      projectId: projectIds['radio-go'],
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
    {
      id: 'seed-transaccion-8',
      type: TransactionType.EXPENSE,
      amount: 3499.9,
      description: 'Gasto sin categoría ni relaciones',
      date: new Date('2024-04-02'),
    },
    {
      id: 'seed-transaccion-9',
      type: TransactionType.INCOME,
      amount: 120000.5,
      description: 'Cuota - Estudio Contable Río',
      date: new Date('2024-04-10'),
      category: 'Desarrollo web',
      projectId: projectIds['estudio-contable-rio'],
      clientId: createdClients[0].id,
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
    {
      id: 'seed-testimonio-4',
      content: 'Buen acompañamiento durante la etapa de relevamiento.',
      rating: 4,
      featured: false,
      clientId: createdClients[4].id,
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

  // Un mensaje de contacto por estado
  const messages = [
    { id: 'seed-mensaje-pendiente', status: MessageStatus.PENDING, name: 'Ana Ruiz', email: 'ana@example.com', message: 'Quisiera un presupuesto para una tienda en línea.' },
    { id: 'seed-mensaje-leido', status: MessageStatus.READ, name: 'Bruno Sosa', email: 'bruno@example.com', company: 'Sosa Hnos.', message: '¿Hacen mantenimiento de sitios ya publicados?' },
    { id: 'seed-mensaje-respondido', status: MessageStatus.REPLIED, name: 'Carla Méndez', email: 'carla@example.com', phone: '+54 9 11 0000-0000', message: 'Necesito una landing para un evento.' },
    { id: 'seed-mensaje-archivado', status: MessageStatus.ARCHIVED, name: 'Diego Paz', email: 'diego@example.com', message: 'Consulta de ejemplo ya cerrada.' },
  ]
  for (const message of messages) {
    await prisma.contactMessage.upsert({ where: { id: message.id }, update: message, create: message })
  }
  log('✅ Sample contact messages created')

  log('')
  log('🎉 Seed completed successfully!')
  log('')
  log('📧 Admin login credentials:')
  log('   Email: admin@folkode.com.ar')
  log('   Password: la que definiste en SEED_ADMIN_PASSWORD')
  log('')
}
