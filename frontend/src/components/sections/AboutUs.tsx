const steps = [
  {
    number: '01',
    title: 'Diagnóstico & Alcance',
    description:
      'Profundizamos en tus objetivos y necesidades operativas para estructurar una propuesta clara con entregables y plazos viables.',
  },
  {
    number: '02',
    title: 'Diseño & Arquitectura',
    description:
      'Definimos interfaces accesibles y una base técnica escalable con buenas prácticas, garantizando seguridad y rendimiento.',
  },
  {
    number: '03',
    title: 'Desarrollo en Sprints',
    description:
      'Programamos en ciclos ágiles e iterativos. Mostramos avances periódicos para validar cada funcionalidad con vos.',
  },
  {
    number: '04',
    title: 'Despliegue & Soporte',
    description:
      'Configuramos el entorno productivo, verificamos la estabilidad del sistema y acompañamos la evolución técnica del producto.',
  },
]

export default function AboutUs() {
  return (
    <section id="como-trabajamos" className="py-20 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-base)]">
      <div className="container mx-auto px-4 sm:px-6 max-w-5xl">
        <div className="text-center mb-12">
          <span className="text-xs font-semibold text-[var(--color-brand-green)] tracking-wider uppercase mb-2 block">
            Metodología
          </span>
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-[var(--color-text-primary)] mb-4">
            Cómo trabajamos
          </h2>
          <p className="text-[var(--color-text-secondary)] text-base max-w-2xl mx-auto">
            Procesos transparentes, comunicación directa sin intermediarios y un compromiso estricto con el resultado final.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {steps.map((step) => (
            <div key={step.number} className="card-clean flex flex-col justify-between">
              <div>
                <span className="text-xs font-bold text-[var(--color-brand-green)] font-mono block mb-3">
                  {step.number}
                </span>
                <h3 className="text-lg font-bold text-[var(--color-text-primary)] mb-2">
                  {step.title}
                </h3>
                <p className="text-xs text-[var(--color-text-secondary)] leading-relaxed">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}