'use client'

import Image from 'next/image'
import { motion } from 'motion/react'
import { ChevronRight, Sparkles, User, Building2, Factory } from 'lucide-react'

export default function Hero() {
  return (
    <section
      id="inicio"
      className="relative overflow-hidden min-h-screen flex flex-col items-center justify-start pt-36 md:pt-44 pb-20 px-4 sm:px-6"
    >
      {/* Dynamic Background Elements */}
      <div className="absolute top-[10%] left-[-5%] w-[400px] h-[400px] bg-brand-moss/10 rounded-full blur-[120px] -z-10 animate-pulse pointer-events-none" />
      <div className="absolute bottom-[20%] right-[-5%] w-[500px] h-[500px] bg-brand-petrol/20 rounded-full blur-[150px] -z-10 pointer-events-none" />

      <div className="max-w-7xl mx-auto relative w-full">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, ease: [0.4, 0, 0.2, 1] }}
          className="flex flex-col items-center text-center"
        >
          {/* Badge institucional */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full glass border border-brand-moss/20 text-xs font-bold tracking-widest text-brand-moss mb-8 uppercase shadow-subtle">
            <Sparkles className="w-3.5 h-3.5" />
            Software Factory • Hecho en Argentina
          </div>

          {/* Título Principal */}
          <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-black mb-6 tracking-tight text-white max-w-5xl leading-[1.15]">
            Si lo podes pensar,<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-moss via-white to-brand-petrol text-glow-green">
              lo podemos programar
            </span>
          </h1>

          {/* Subtítulo */}
          <p className="max-w-2xl text-base sm:text-lg md:text-xl text-text-secondary mb-10 font-medium leading-relaxed">
            Transformamos ideas<br className="hidden sm:inline" /> en soluciones reales e innovadoras
          </p>

          {/* Botones de acción / CTAs */}
          <div className="flex flex-col sm:flex-row justify-center items-center gap-4 sm:gap-6 mb-16 w-full max-w-md sm:max-w-none">
            <a
              href="https://wa.me/5491167906178"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-brand px-8 py-4 rounded-md font-bold text-base flex items-center justify-center gap-3 w-full sm:w-auto group shadow-card"
            >
              <User className="w-5 h-5" />
              <span>Emprendedor</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </a>

            <a
              href="https://wa.me/5491169695436"
              target="_blank"
              rel="noopener noreferrer"
              className="btn px-8 py-4 bg-white text-canvas hover:bg-brand-moss hover:text-canvas rounded-md font-bold text-base transition-all flex items-center justify-center gap-3 w-full sm:w-auto group shadow-card"
            >
              <Building2 className="w-5 h-5" />
              <span>Empresa</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </a>

            <a
              href="https://wa.me/5491165020777"
              target="_blank"
              rel="noopener noreferrer"
              className="btn px-8 py-4 glass text-white hover:border-brand-moss/50 rounded-md font-bold text-base transition-all flex items-center justify-center gap-3 w-full sm:w-auto group shadow-card"
            >
              <Factory className="w-5 h-5" />
              <span>Pyme</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </a>
          </div>

          {/* Featured Workspace Card */}
          <div className="w-full max-w-5xl mx-auto mt-4 relative">
            <div className="absolute -inset-1 bg-gradient-to-r from-brand-moss/20 to-brand-petrol/20 blur-xl opacity-40 rounded-lg pointer-events-none" />
            <div className="relative glass rounded-lg border border-border-subtle p-3 sm:p-6 shadow-card overflow-hidden group">
              <div className="w-full flex justify-center items-center rounded-md bg-canvas relative min-h-[320px] sm:min-h-[420px] overflow-hidden">
                {/* Imagen mobile */}
                <div className="block sm:hidden w-full h-full absolute inset-0">
                  <Image
                    src="/images/hero-featured-mobile.png"
                    alt="Folkode Studio Mobile"
                    fill
                    className="object-cover opacity-90 transition-transform duration-700"
                  />
                </div>
                {/* Imagen desktop/tablet */}
                <div className="hidden sm:block w-full h-full absolute inset-0">
                  <Image
                    src="/images/hero-featured.jpg"
                    alt="Folkode Studio"
                    fill
                    className="object-cover opacity-90 group-hover:scale-105 transition-transform duration-700"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/40 to-transparent flex flex-col justify-end p-6 sm:p-10 text-left">
                  <span className="text-brand-moss font-bold tracking-widest text-xs uppercase mb-2">
                    Nuestro Espacio de Trabajo
                  </span>
                  <h3 className="text-2xl sm:text-3xl font-bold text-white max-w-xl m-0">
                    Donde las ideas se convierten en soluciones reales.
                  </h3>
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}