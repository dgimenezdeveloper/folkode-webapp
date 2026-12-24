import Link from "next/link";
import {
  FiFolder,
  FiUsers,
  FiDollarSign,
  FiMessageSquare,
} from "react-icons/fi";
import type { IconType } from "react-icons";
import { puedeVerRutaAdmin } from "@/lib/auth/permisos";

interface QuickAction {
  href: string;
  label: string;
  Icon: IconType;
  /** Color del ícono (contraste ≥ 3:1 sobre #1e2a3a). */
  iconColor: string;
  /** Clases completas (Tailwind necesita verlas enteras) para hover, foco y pulsado. */
  link: string;
  iconBox: string;
}

export const QUICK_ACTIONS: QuickAction[] = [
  {
    href: "/admin/proyectos/nuevo",
    label: "Nuevo Proyecto",
    Icon: FiFolder,
    iconColor: "#86A869",
    link: "hover:border-[#86A869]/70 hover:bg-[#86A869]/10 focus-visible:border-[#86A869]/70 focus-visible:bg-[#86A869]/10 active:bg-[#86A869]/20",
    iconBox: "group-hover:bg-[#86A869]/20 group-focus-visible:bg-[#86A869]/20",
  },
  {
    href: "/admin/clientes/nuevo",
    label: "Nuevo Cliente",
    Icon: FiUsers,
    iconColor: "#5BA4D6",
    link: "hover:border-[#5BA4D6]/70 hover:bg-[#5BA4D6]/10 focus-visible:border-[#5BA4D6]/70 focus-visible:bg-[#5BA4D6]/10 active:bg-[#5BA4D6]/20",
    iconBox: "group-hover:bg-[#5BA4D6]/20 group-focus-visible:bg-[#5BA4D6]/20",
  },
  {
    href: "/admin/finanzas/nueva",
    label: "Nueva Transacción",
    Icon: FiDollarSign,
    iconColor: "#4ADE80",
    link: "hover:border-[#4ADE80]/70 hover:bg-[#4ADE80]/10 focus-visible:border-[#4ADE80]/70 focus-visible:bg-[#4ADE80]/10 active:bg-[#4ADE80]/20",
    iconBox: "group-hover:bg-[#4ADE80]/20 group-focus-visible:bg-[#4ADE80]/20",
  },
  {
    href: "/admin/mensajes",
    label: "Ver Mensajes",
    Icon: FiMessageSquare,
    iconColor: "#C084FC",
    link: "hover:border-[#C084FC]/70 hover:bg-[#C084FC]/10 focus-visible:border-[#C084FC]/70 focus-visible:bg-[#C084FC]/10 active:bg-[#C084FC]/20",
    iconBox: "group-hover:bg-[#C084FC]/20 group-focus-visible:bg-[#C084FC]/20",
  },
];

export function QuickActions({ role }: { role?: string }) {
  const acciones = role
    ? QUICK_ACTIONS.filter((a) => puedeVerRutaAdmin(a.href, role))
    : QUICK_ACTIONS;

  return (
    <div className="bg-[#10182a] rounded-3xl border-2 border-[#1e2a3a] shadow-xl p-4 sm:p-6">
      <h3 className="font-bold text-base sm:text-lg text-white mb-4 sm:mb-6">
        Acciones Rápidas
      </h3>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
        {acciones.map(({ href, label, Icon, iconColor, link, iconBox }) => (
          <Link
            key={href}
            href={href}
            className={`group flex flex-col items-center gap-2 sm:gap-3 p-3 sm:p-6 rounded-xl border-2 border-[#2b3a4f] transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#86A869] ${link}`}
          >
            <div
              className={`p-2 sm:p-4 rounded-xl bg-[#1e2a3a] transition-colors ${iconBox}`}
            >
              <Icon
                aria-hidden="true"
                className="w-5 h-5 sm:w-7 sm:h-7"
                style={{ color: iconColor }}
              />
            </div>
            <span className="text-xs sm:text-sm font-semibold text-gray-300 group-hover:text-white group-focus-visible:text-white transition-colors text-center">
              {label}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
