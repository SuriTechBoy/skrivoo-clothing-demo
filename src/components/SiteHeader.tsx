"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Heart, Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useDemo } from "./DemoProvider";

const NAV_LINKS = [
  { label: "MEN", href: "/men/" },
  { label: "FOOTWEAR", href: "/footwear/" },
  { label: "ACCESSORIES", href: "/accessories/" },
  { label: "GYM WEAR", href: "/gym-wear/" },
  { label: "NEW ARRIVALS", href: "/new-arrivals/" },
  { label: "OFFERS", href: "/offers/" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { state, markNotificationsRead } = useDemo();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [query, setQuery] = useState("");

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/pos") || pathname?.startsWith("/whatsapp-sim")) {
    return null;
  }

  const bagCount = state?.cart.reduce((a, b) => a + b.qty, 0) || 0;
  const wishCount = state?.wishlistIds.length || 0;
  const custNotifs = state?.notifications.filter((n) => n.audience === "CUSTOMER") || [];
  const unread = custNotifs.filter((n) => !n.read).length;

  const searchHits = query.trim() && state
    ? state.products
        .filter(
          (p) =>
            p.status === "PUBLISHED" &&
            p.photoVerified &&
            `${p.title} ${p.category} ${p.department} ${p.styleCode}`.toLowerCase().includes(query.trim().toLowerCase())
        )
        .slice(0, 6)
    : [];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[#E5E7EB]">
      {/* Slim Black Announcement Strip */}
      <div className="bg-[#09090B] text-white text-[11px] font-medium px-4 py-1.5 flex items-center justify-between gap-2">
        <p className="truncate">
          <span className="text-[#D90429] font-bold uppercase mr-1.5">Demo</span>
          Use code <strong>AFTERDARK10</strong> or <strong>SHIVA200</strong> · Client demonstration — sample data
        </p>
        <p className="hidden sm:block text-white/75 shrink-0">Tirupati Flagship · Pan-India Delivery</p>
      </div>

      {/* Main Navigation */}
      <div className="mx-auto max-w-[1600px] h-[66px] px-4 md:px-8 lg:px-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setMenuOpen(true)} aria-label="Open menu" className="lg:hidden p-2 -ml-2">
            <Menu className="w-5 h-5" />
          </button>
          <Link href="/" className="shrink-0" aria-label="SKRIVOO Home">
            <img src="/media/brand/skrivoo-logo-black.webp" alt="SKRIVOO" className="h-11 w-auto object-contain" />
          </Link>
        </div>

        <nav className="hidden lg:flex items-center gap-7 text-[12px] font-bold tracking-[0.12em] font-jakarta">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`hover:text-[#D90429] transition-colors ${pathname === l.href ? "text-[#D90429]" : "text-[#111318]"}`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <button type="button" onClick={() => setSearchOpen((v) => !v)} aria-label="Search" className="p-2 hover:text-[#D90429]">
            <Search className="w-[18px] h-[18px]" />
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                markNotificationsRead("CUSTOMER");
              }}
              aria-label="Notifications"
              className="p-2 hover:text-[#D90429] relative"
            >
              <Bell className="w-[18px] h-[18px]" />
              {unread > 0 && (
                <span className="absolute top-1 right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-[#D90429] text-white text-[9px] font-bold flex items-center justify-center">
                  {unread}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E5E7EB] rounded-xl shadow-2xl p-3 space-y-2 z-50">
                <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider">Notifications</span>
                  <button type="button" onClick={() => setNotifOpen(false)}><X className="w-4 h-4 text-[#525866]" /></button>
                </div>
                <div className="max-h-64 overflow-y-auto space-y-2 text-xs">
                  {custNotifs.slice(0, 6).map((n) => (
                    <Link key={n.id} href={n.href || "/account/"} onClick={() => setNotifOpen(false)} className="block p-2 rounded-lg bg-[#F8F9FA] hover:bg-[#F3F4F6]">
                      <p className="font-bold text-[#111318]">{n.title}</p>
                      <p className="text-[#525866] mt-0.5">{n.body}</p>
                    </Link>
                  ))}
                  {custNotifs.length === 0 && <p className="text-[#525866] py-3 text-center">No notifications yet.</p>}
                </div>
              </div>
            )}
          </div>

          <Link href="/wishlist/" aria-label="Wishlist" className="p-2 hover:text-[#D90429] relative hidden sm:inline-flex">
            <Heart className="w-[18px] h-[18px]" />
            {wishCount > 0 && (
              <span className="absolute top-1 right-1 min-w-[15px] h-[15px] px-1 rounded-full bg-[#09090B] text-white text-[9px] font-bold flex items-center justify-center">
                {wishCount}
              </span>
            )}
          </Link>

          <Link href="/account/" aria-label="Account" className="p-2 hover:text-[#D90429] hidden sm:inline-flex">
            <User className="w-[18px] h-[18px]" />
          </Link>

          <Link href="/bag/" aria-label="Shopping bag" className="p-2 hover:text-[#D90429] relative inline-flex items-center gap-1">
            <ShoppingBag className="w-[18px] h-[18px]" />
            <span className="text-xs font-bold tabular-nums">{bagCount}</span>
          </Link>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#E5E7EB] bg-white px-4 py-3">
          <div className="mx-auto max-w-2xl space-y-2">
            <div className="relative">
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && searchHits[0]) {
                    setSearchOpen(false);
                    router.push(`/product/?slug=${encodeURIComponent(searchHits[0].slug)}`);
                  }
                }}
                placeholder="Search shirts, cargo pants, sneakers, gym wear…"
                className="w-full h-10 rounded-lg border border-[#D1D5DB] px-3.5 text-sm focus:border-[#09090B]"
              />
              <button type="button" onClick={() => setSearchOpen(false)} className="absolute right-2 top-1/2 -translate-y-1/2 p-1">
                <X className="w-4 h-4" />
              </button>
            </div>
            {searchHits.length > 0 && (
              <div className="divide-y divide-[#F3F4F6] border border-[#E5E7EB] rounded-lg overflow-hidden">
                {searchHits.map((p) => (
                  <Link
                    key={p.id}
                    href={`/product/?slug=${encodeURIComponent(p.slug)}`}
                    onClick={() => { setSearchOpen(false); setQuery(""); }}
                    className="flex items-center gap-3 p-2.5 hover:bg-[#F9FAFB]"
                  >
                    <img src={p.media[0]?.url || "/media/brand/skrivoo-logo-black.webp"} alt={p.title} className="w-10 h-12 object-cover object-top rounded" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold truncate">{p.title}</p>
                      <p className="text-xs text-[#525866]">{p.department} · {p.category}</p>
                    </div>
                    <span className="text-sm font-bold text-[#D90429] tabular-nums">₹{Math.round(p.pricePaise / 100).toLocaleString("en-IN")}</span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {menuOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 bg-black/65 flex lg:hidden">
          <div className="w-72 bg-white h-full p-5 flex flex-col gap-5">
            <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-3">
              <img src="/media/brand/skrivoo-logo-black.webp" alt="SKRIVOO" className="h-9 w-auto" />
              <button type="button" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X className="w-5 h-5" /></button>
            </div>
            <nav className="flex flex-col gap-3 text-sm font-bold uppercase tracking-wider">
              {NAV_LINKS.map((l) => (
                <Link key={l.href} href={l.href} onClick={() => setMenuOpen(false)} className="py-1.5 hover:text-[#D90429]">{l.label}</Link>
              ))}
              <Link href="/wishlist/" onClick={() => setMenuOpen(false)} className="py-1.5">Wishlist ({wishCount})</Link>
              <Link href="/account/" onClick={() => setMenuOpen(false)} className="py-1.5">Account &amp; Orders</Link>
              <Link href="/demo-access/" onClick={() => setMenuOpen(false)} className="py-1.5 text-[#D90429]">Demo Launcher</Link>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
