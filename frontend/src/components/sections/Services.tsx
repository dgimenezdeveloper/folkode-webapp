import { Globe, Database, ShoppingBag, Cpu } from 'lucide-react'

const services = [
  {
    icon: Globe,
    title: 'Desarrollo Web & Plataformas',
    description:
      'Aplicaciones web modernas, intuitivas y optimizadas para conversión desarrolladas con React, Next.js y TypeScript.',
  },
  {
    icon: Database,
    title: 'Sistemas de Gestión (ERP / CRM)',
    description:
      'Automatización de flujos de trabajo, control de stock, facturación y paneles operativos diseñados para tu dinámica diaria.',
  },
  {
    icon: ShoppingBag,
    title: 'E-commerce & Transacciones',
    description:
      'Tiendas online de alto rendimiento con pasarelas de pago integradas, gestión de pedidos y sincronización de inventario.',
  },
  {
    icon: Cpu,
    title: 'Integraciones & Automatización',
    description:
      'Conexión segura entre sistemas mediante APIs REST, sincronización de bases de datos y modernización de herramientas legadas.',
  },
]

export default function Services() {
  return (
    <section id="servicios" className="py-20 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-base)]">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="text-center mb-12">
          <span className="text-xs font-semibold text-[var(--color-brand-green)] tracking-wider uppercase mb-2 block">
            Servicios
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[var(--color-text-primary)] mb-4">
            Qué hacemos
          </h2>
          <p className="text-[var(--color-text-secondary)] text-base max-w-2xl mx-auto">
            Combinamos visión técnica y pragmatismo de negocio para construir herramientas digitales que resuelven problemas concretos.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {services.map((service) => {
            const Icon = service.icon
            return (
              <div
                key={service.title}
                className="card-clean flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-lg bg-[var(--color-bg-elevated)] border border-[var(--color-border-subtle)] flex items-center justify-center text-[var(--color-brand-green)] mb-4">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-bold text-[var(--color-text-primary)] mb-2">
                    {service.title}
                  </h3>
                  <p className="text-sm text-[var(--color-text-secondary)] leading-relaxed">
                    {service.description}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}