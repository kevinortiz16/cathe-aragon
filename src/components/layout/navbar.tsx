"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { SUBSCRIBE_ENABLED } from "@/lib/flags";
import { PlanesDropdown } from "./planes-dropdown";
import { AccountDropdown } from "./account-dropdown";
import type { User } from "@supabase/supabase-js";
import { TiendaDropdown } from "./tienda-dropdown";
import { CITY_LABELS, CITY_SLUGS } from "@/lib/cities";

const links = [
  { href: "/", label: "Inicio" },
  { href: "/planes", label: "Planes" },
  { href: "/blog", label: "Blog" },
  { href: "/sobre-tatakoa", label: "Sobre TATAKOA" },
];

// Menú del celular: todo lo que hay en el menú de escritorio, por secciones.
const mobileSections = [
  {
    title: "Planes",
    links: [
      { href: "/planes", label: "Todos los planes de la semana" },
      ...CITY_SLUGS.map((slug) => ({ href: `/planes/${slug}`, label: CITY_LABELS[slug] })),
    ],
  },
  {
    title: "Tienda",
    links: [
      { href: "/tienda/plantillas", label: "Guías digitales interactivas" },
      { href: "/tienda/productos", label: "Productos" },
    ],
  },
  {
    title: "TATAKOA",
    links: [
      { href: "/", label: "Inicio" },
      { href: "/blog", label: "Blog" },
      { href: "/sobre-tatakoa", label: "Sobre TATAKOA" },
      { href: "/contacto", label: "Contacto" },
    ],
  },
];

export function Navbar() {
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const supabase = createClient();
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => listener.subscription.unsubscribe();
  }, [supabase]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.refresh();
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/blog?q=${encodeURIComponent(query.trim())}`);
      setSearchOpen(false);
      setQuery("");
    }
  };

  const navLinkClass =
    "whitespace-nowrap leading-none text-xs font-semibold uppercase tracking-widest text-white/80 hover:text-tatakoa-terracotta px-4 py-2 transition-colors";

  return (
    <header className="sticky top-0 z-50 bg-tatakoa-charcoal">
      <nav className="mx-auto max-w-7xl px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center shrink-0">
          <Image
            src="/Logo_Negativo.svg"
            alt="TATAKOA"
            width={160}
            height={21}
            preload
            className="h-6 w-auto"
          />
        </Link>

        <ul className="hidden md:flex items-center gap-1">
          <li>
            <Link href="/" className={navLinkClass}>
              Inicio
            </Link>
          </li>
          <li>
            <PlanesDropdown navLinkClass={navLinkClass} />
          </li>
          <li>
            <TiendaDropdown navLinkClass={navLinkClass} />
          </li>
          {links
            .filter((l) => l.href !== "/planes" && l.href !== "/")
            .map((link) => (
              <li key={link.href}>
                <Link href={link.href} className={navLinkClass}>
                  {link.label}
                </Link>
              </li>
            ))}
        </ul>

        <div className="hidden md:flex items-center gap-2">
          {/* Buscador */}
          <div className="flex items-center">
            {searchOpen && (
              <form onSubmit={handleSearch} className="mr-1">
                <input
                  autoFocus
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onBlur={() => !query && setSearchOpen(false)}
                  placeholder="Buscar..."
                  className="w-44 rounded-full bg-white/15 text-white placeholder-white/60 text-sm px-4 py-1.5 focus:outline-none focus:bg-white/25 transition-colors"
                />
              </form>
            )}
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              aria-label="Buscar"
              className="text-white/90 hover:text-white hover:bg-black/15 rounded-full p-2 transition-colors"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="7" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </button>
          </div>

          {user ? (
            <AccountDropdown navLinkClass={navLinkClass} onLogout={handleLogout} />
          ) : (
            <Link href="/login" className={navLinkClass}>
              Iniciar sesión
            </Link>
          )}
          <Link
            href="/tienda"
            className="text-sm bg-white text-tatakoa-charcoal px-4 py-2 rounded-full font-medium hover:bg-white/90 transition-colors"
          >
            Ver tienda
          </Link>
        </div>

        <button
          className="md:hidden text-white"
          onClick={() => setOpen(!open)}
          aria-label={open ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={open}
        >
          <span className="block w-6 h-0.5 bg-white mb-1.5" />
          <span className="block w-6 h-0.5 bg-white mb-1.5" />
          <span className="block w-6 h-0.5 bg-white" />
        </button>
      </nav>

      {open && (
        <div className="md:hidden px-4 pb-6 max-h-[calc(100vh-4rem)] overflow-y-auto">
          <form onSubmit={handleSearch} className="mb-4">
            <label htmlFor="mobile-search" className="sr-only">Buscar en el blog</label>
            <input
              id="mobile-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar en el blog..."
              className="w-full rounded-full bg-white/15 text-white placeholder-white/60 text-sm px-4 py-2 focus:outline-none"
            />
          </form>
          <ul className="flex flex-col gap-1 text-sm">
            {mobileSections.map((section) => (
              <li key={section.title}>
                <p className="px-4 pt-3 pb-1 text-[11px] font-semibold uppercase tracking-widest text-tatakoa-sand">
                  {section.title}
                </p>
                <ul>
                  {section.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={() => setOpen(false)}
                        className="block text-white/90 hover:bg-white/10 rounded-full px-4 py-2.5 transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
            <li className="border-t border-white/10 mt-3 pt-3">
              {user ? (
                <>
                  {SUBSCRIBE_ENABLED && (
                    <Link
                      href="/cuenta/descargas"
                      onClick={() => setOpen(false)}
                      className="block text-white/90 hover:bg-white/10 rounded-full px-4 py-2.5 transition-colors"
                    >
                      Mis descargas
                    </Link>
                  )}
                  <Link
                    href="/cuenta/compras"
                    onClick={() => setOpen(false)}
                    className="block text-white/90 hover:bg-white/10 rounded-full px-4 py-2.5 transition-colors"
                  >
                    Mis compras
                  </Link>
                  <button
                    onClick={() => {
                      setOpen(false);
                      handleLogout();
                    }}
                    className="block w-full text-left text-white/60 hover:bg-white/10 rounded-full px-4 py-2.5 transition-colors"
                  >
                    Cerrar sesión
                  </button>
                </>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setOpen(false)}
                  className="block text-white/90 hover:bg-white/10 rounded-full px-4 py-2.5 transition-colors"
                >
                  Iniciar sesión
                </Link>
              )}
            </li>
          </ul>
        </div>
      )}
    </header>
  );
}