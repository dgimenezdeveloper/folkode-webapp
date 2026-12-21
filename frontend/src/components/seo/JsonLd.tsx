// Emite datos estructurados como <script type="application/ld+json">.
// Se escapa "<" para que ningún texto pueda cerrar el script.
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}
