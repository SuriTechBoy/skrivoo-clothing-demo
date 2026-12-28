"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ChevronLeft, ChevronRight, Heart, Pause, Play, Plus, ShoppingBag, X } from "lucide-react";
import { HERO_AUTOPLAY_MS, RUNWAY_THEMES, type RunwayThemeConfig } from "@/data/hero-runway-themes";
import { compareStandardSizes } from "@/lib/catalog/size-sort";
import { useDemo } from "./DemoProvider";

function getWrappedOffset(index: number, center: number, total: number): number {
  let d = ((index - center) % total + total) % total;
  if (d > total / 2) d -= total;
  return d;
}

export function HeroRunway() {
  const { state, addToBag, toggleWishlist } = useDemo();
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const total = RUNWAY_THEMES.length;

  const [activeIdx, setActiveIdx] = useState(0);
  const [prevIdx, setPrevIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [videoReady, setVideoReady] = useState(false);
  const [drawerLook, setDrawerLook] = useState<RunwayThemeConfig | null>(null);
  const [selectedVariantByCode, setSelectedVariantByCode] = useState<Record<string, string>>({});
  const [addedCode, setAddedCode] = useState<string | null>(null);
  const [timerEpoch, setTimerEpoch] = useState(0);

  const productByCode = useMemo(() => {
    const map = new Map<string, NonNullable<typeof state>["products"][number]>();
    if (state) for (const p of state.products) map.set(p.styleCode, p);
    return map;
  }, [state]);

  useEffect(() => {
    const sync = () => setIsMobile(window.innerWidth < 768);
    sync();
    window.addEventListener("resize", sync, { passive: true });
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const syncMotion = () => setReducedMotion(Boolean(mq?.matches));
    syncMotion();
    mq?.addEventListener?.("change", syncMotion);
    return () => {
      window.removeEventListener("resize", sync);
      mq?.removeEventListener?.("change", syncMotion);
    };
  }, []);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (reducedMotion) { v.pause(); return; }
    const p = v.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  }, [reducedMotion, isMobile]);

  const goTo = useCallback((nextRaw: number) => {
    const next = ((nextRaw % total) + total) % total;
    setActiveIdx((cur) => { if (cur === next) return cur; setPrevIdx(cur); return next; });
    setTimerEpoch((n) => n + 1);
  }, [total]);

  const step = useCallback((delta: number) => goTo(activeIdx + delta), [activeIdx, goTo]);

  const shouldAutoPlay = !paused && !reducedMotion && !drawerLook;

  useEffect(() => {
    if (!shouldAutoPlay) return;
    const t = window.setInterval(() => {
      setActiveIdx((cur) => { const next = (cur + 1) % total; setPrevIdx(cur); return next; });
    }, HERO_AUTOPLAY_MS);
    return () => window.clearInterval(t);
  }, [shouldAutoPlay, total, timerEpoch]);

  const active = RUNWAY_THEMES[activeIdx]!;
  const activeProduct = productByCode.get(active.styleCode);
  const touchStartX = useRef<number | null>(null);
  const centerXPct = isMobile ? 50 : 56;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (drawerLook) {
        if (e.key === "Escape") setDrawerLook(null);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerLook, step]);

  return (
    <>
      <section
        ref={sectionRef}
        aria-label="SKRIVOO Full-Width Interactive Founder Runway"
        data-active-look={active.id}
        data-autoplay-ms={String(HERO_AUTOPLAY_MS)}
        onTouchStart={(e) => { touchStartX.current = e.touches[0]?.clientX ?? null; }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null) return;
          const dx = (e.changedTouches[0]?.clientX ?? touchStartX.current) - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(dx) >= 42) step(dx < 0 ? 1 : -1);
        }}
        style={{ backgroundColor: active.bgBase }}
        className="relative w-full overflow-hidden h-[calc(100svh-104px)] min-h-[600px] max-h-[860px] select-none transition-[background-color] duration-[600ms]"
      >
        {/* Dynamic Colour Crossfade */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1]">
          {RUNWAY_THEMES.map((look, i) => (
            <div
              key={look.id}
              style={{
                opacity: i === activeIdx ? 1 : 0,
                background: `radial-gradient(68% 68% at ${centerXPct}% 32%, ${look.bgSecondary} 0%, ${look.bgBase} 72%), linear-gradient(125deg, ${look.bgBase} 0%, ${look.bgSecondary}66 50%, ${look.bgBase} 100%)`,
                transition: reducedMotion ? "none" : "opacity 600ms cubic-bezier(0.65,0,0.35,1)",
              }}
              className="absolute inset-0"
            />
          ))}
        </div>

        {/* Continuous Seamless Background Video */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
          {!reducedMotion && (
            <video
              ref={videoRef}
              key={isMobile ? "m" : "d"}
              data-testid="hero-bg-video"
              autoPlay muted loop playsInline preload="auto"
              poster="/media/hero-runway/video/runway-atmosphere-poster.webp"
              onCanPlay={() => setVideoReady(true)}
              style={{ opacity: videoReady ? active.videoOpacity : 0.16, mixBlendMode: active.isDark ? "screen" : "multiply", transition: "opacity 600ms ease" }}
              className="w-full h-full object-cover"
            >
              {isMobile ? (
                <source src="/media/hero-runway/video/runway-atmosphere-mobile.mp4" type="video/mp4" />
              ) : (
                <>
                  <source src="/media/hero-runway/video/runway-atmosphere-desktop.webm" type="video/webm" />
                  <source src="/media/hero-runway/video/runway-atmosphere-desktop.mp4" type="video/mp4" />
                </>
              )}
            </video>
          )}
          <div style={{ backgroundColor: active.videoBlendColor, opacity: active.isDark ? 0.24 : 0.14, mixBlendMode: "color", transition: "background-color 600ms ease" }} className="absolute inset-0" />
          <div style={{ background: `radial-gradient(50% 48% at ${centerXPct}% 28%, ${active.spotlightColor} 0%, transparent 74%), radial-gradient(42% 40% at 18% 82%, ${active.ambientGlow} 0%, transparent 72%)` }} className="absolute inset-0" />
          <div style={{ background: `linear-gradient(180deg, transparent 0%, ${active.floorColor}CC 52%, ${active.floorColor} 100%)` }} className="absolute inset-x-0 bottom-0 h-[31%]" />
        </div>

        {/* Backdrop Word */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center z-[4]">
          <span
            className="whitespace-nowrap font-anton uppercase tracking-[0.03em] leading-none"
            style={{
              fontSize: "clamp(4.4rem, 17vw, 18rem)",
              color: active.isDark ? "rgba(255,255,255,0.07)" : "rgba(9,9,11,0.06)",
              WebkitTextStroke: active.isDark ? `1.5px ${active.accentColor}44` : "1.5px rgba(9,9,11,0.10)",
            }}
          >
            {active.backdropWord}
          </span>
        </div>

        {/* 10 Transparent Shiva Cutouts */}
        <div className="relative z-10 w-full h-full">
          {RUNWAY_THEMES.map((look, idx) => {
            const offset = getWrappedOffset(idx, activeIdx, total);
            const prevOffset = getWrappedOffset(idx, prevIdx, total);
            const abs = Math.abs(offset);
            const sign = offset < 0 ? -1 : 1;
            const isCenter = abs === 0;
            const isTeleport = Math.abs(offset - prevOffset) > 4;

            let xPct = centerXPct, scale = 1, opacity = 1, blurPx = 0, zIndex = 30, yPx = 0;
            if (isMobile) {
              if (abs === 0) { xPct = 50; scale = 0.96; opacity = 1; zIndex = 30; }
              else if (abs === 1) { xPct = 50 + sign * 44; scale = 0.74; opacity = 0.56; blurPx = 1.8; zIndex = 16; yPx = -22; }
              else { xPct = 50 + sign * 90; scale = 0.55; opacity = 0; zIndex = 4; }
            } else {
              if (abs === 0) { xPct = centerXPct; scale = 1.02; opacity = 1; zIndex = 30; }
              else if (abs === 1) { xPct = centerXPct + sign * 21; scale = 0.84; opacity = 0.92; blurPx = 0.8; zIndex = 22; yPx = -24; }
              else if (abs === 2) { xPct = centerXPct + sign * 38; scale = 0.69; opacity = 0.62; blurPx = 2.6; zIndex = 14; yPx = -46; }
              else { xPct = centerXPct + sign * 58; scale = 0.55; opacity = 0; zIndex = 4; }
            }

            return (
              <div
                key={look.id}
                style={{
                  position: "absolute", left: `${xPct}%`, bottom: isMobile ? "clamp(196px, 28svh, 232px)" : "clamp(64px, 8svh, 88px)",
                  height: isMobile ? "clamp(310px, 49svh, 455px)" : "clamp(460px, 76svh, 740px)", aspectRatio: "900 / 1320",
                  zIndex, opacity, filter: blurPx > 0.05 ? `blur(${blurPx}px)` : "none",
                  transform: `translate3d(-50%, ${yPx}px, 0) scale(${scale})`, transformOrigin: "50% 100%",
                  transition: isTeleport || reducedMotion ? "none" : "left 580ms cubic-bezier(0.65,0,0.35,1), transform 580ms cubic-bezier(0.65,0,0.35,1), opacity 520ms ease",
                  pointerEvents: abs <= 2 ? "auto" : "none",
                }}
              >
                <div aria-hidden="true" className="absolute left-1/2 -translate-x-1/2 bottom-[0.6%] w-[56%] h-[4%] rounded-full bg-black/55 blur-[5px]" />
                <button
                  type="button"
                  onClick={() => (isCenter ? setDrawerLook(look) : goTo(idx))}
                  aria-label={isCenter ? `Shop ${look.title}` : `Focus ${look.title}`}
                  className="block w-full h-full cursor-pointer focus:outline-none"
                >
                  <img src={look.cutoutUrl} alt={`Shiva wearing ${look.title}`} draggable={false} className="w-full h-full object-contain object-bottom pointer-events-none" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Contrast Scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] sm:h-[48%] z-20"
          style={{
            background: active.isDark
              ? "linear-gradient(180deg, transparent 0%, rgba(9,9,11,0.58) 58%, rgba(9,9,11,0.92) 100%)"
              : "linear-gradient(180deg, transparent 0%, rgba(245,243,238,0.74) 64%, rgba(240,237,232,0.95) 100%)",
          }}
        />

        {/* Top-Right Controls */}
        <div className="absolute top-4 right-4 sm:top-6 sm:right-8 lg:right-12 z-30 flex items-center gap-2">
          <button type="button" onClick={() => step(-1)} aria-label="Previous look" className={`w-9 h-9 rounded-full border flex items-center justify-center ${active.isDark ? "border-white/30 bg-black/40 text-white" : "border-[#09090B]/25 bg-white/75 text-[#09090B]"}`}>
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className={`h-9 px-3.5 rounded-full border inline-flex items-center gap-1.5 text-[12px] font-bold tracking-[0.14em] tabular-nums ${active.isDark ? "border-white/25 bg-black/50 text-white" : "border-[#09090B]/20 bg-white/85 text-[#09090B]"}`}>
            <span style={{ color: active.accentColor }}>{active.num}</span><span className="opacity-50">/</span><span>10</span>
          </span>
          <button type="button" onClick={() => step(1)} aria-label="Next look" className={`w-9 h-9 rounded-full border flex items-center justify-center ${active.isDark ? "border-white/30 bg-black/40 text-white" : "border-[#09090B]/25 bg-white/75 text-[#09090B]"}`}>
            <ChevronRight className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => setPaused((p) => !p)} aria-label={paused ? "Resume autoplay" : "Pause autoplay"} className={`hidden sm:inline-flex w-9 h-9 rounded-full border items-center justify-center ${active.isDark ? "border-white/30 bg-black/40 text-white" : "border-[#09090B]/25 bg-white/75 text-[#09090B]"}`}>
            {paused ? <Play className="w-3.5 h-3.5 fill-current ml-0.5" /> : <Pause className="w-3.5 h-3.5 fill-current" />}
          </button>
        </div>

        {/* Bottom-Left Editorial Copy */}
        <div className="absolute left-4 right-4 sm:right-auto sm:left-8 lg:left-12 bottom-[84px] sm:bottom-8 lg:bottom-10 z-30 max-w-[450px]" style={{ color: active.textColor }}>
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] mb-2">
            <span className="inline-block w-6 h-[2px]" style={{ backgroundColor: active.accentColor }} />
            <span>SKRIVOO / FOUNDER COLLECTION</span>
          </div>
          <h1 key={active.id} className="font-anton uppercase leading-[0.94] sk-fade-up" style={{ fontSize: "clamp(2rem, 4.3vw, 3.9rem)" }}>
            {active.headline}
          </h1>
          <div className="mt-2.5 flex flex-wrap items-center gap-2.5">
            <p className="font-outfit text-[17px] font-bold">{active.title}</p>
            {activeProduct && active.exactMatch ? (
              <span className="text-[14px] font-extrabold tabular-nums px-2.5 py-0.5 rounded-sm text-white" style={{ backgroundColor: active.accentColor }}>
                ₹{Math.round(activeProduct.pricePaise / 100).toLocaleString("en-IN")}
              </span>
            ) : (
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm border" style={{ borderColor: active.isDark ? "rgba(255,255,255,0.45)" : "rgba(9,9,11,0.3)" }}>
                {active.primaryClassification === "MISSING_PRODUCT" ? "Editorial Look" : "Similar Style"}
              </span>
            )}
          </div>
          <p className="text-[13px] sm:text-[14px] font-medium mt-1 max-w-[390px] hidden sm:block" style={{ color: active.mutedTextColor }}>
            {active.description}
          </p>
          <div className="mt-3.5 flex flex-wrap gap-2.5">
            <button
              type="button"
              data-testid="hero-shop-look-btn"
              onClick={() => setDrawerLook(active)}
              style={{ backgroundColor: active.isDark ? "#FAFAFA" : "#09090B", color: active.isDark ? "#09090B" : "#FAFAFA" }}
              className="h-10 sm:h-11 px-5 text-[11px] font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 shadow-lg"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{active.exactMatch ? "Shop This Look" : "Explore Similar Styles"}</span>
            </button>
            <Link href="/men/" style={{ borderColor: active.isDark ? "rgba(255,255,255,0.5)" : "rgba(9,9,11,0.38)", color: active.textColor }} className="h-10 sm:h-11 px-4 border text-[11px] font-bold uppercase tracking-[0.14em] inline-flex items-center gap-1.5">
              <span>Explore Collection</span> <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Bottom-Right Thumbnails */}
        <nav aria-label="Runway thumbnails" className="absolute bottom-3 sm:bottom-8 lg:bottom-10 left-3 right-3 sm:left-auto sm:right-[168px] z-30 flex items-center justify-center sm:justify-end">
          <div className={`flex items-end gap-1 sm:gap-1.5 px-2.5 py-1.5 rounded-lg border backdrop-blur-md overflow-x-auto sk-no-scrollbar max-w-full ${active.isDark ? "bg-black/50 border-white/25" : "bg-white/75 border-[#09090B]/20"}`}>
            {RUNWAY_THEMES.map((look, i) => {
              const isAct = i === activeIdx;
              return (
                <button
                  key={look.id}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={`Select look ${look.num}: ${look.title}`}
                  style={{ borderColor: isAct ? active.accentColor : "rgba(255,255,255,0.12)" }}
                  className={`relative shrink-0 w-[30px] sm:w-[36px] lg:w-[40px] h-[46px] sm:h-[52px] lg:h-[58px] rounded-[5px] border-2 overflow-hidden flex items-end justify-center ${isAct ? "opacity-100 scale-105 bg-white/20" : "opacity-80 hover:opacity-100 bg-white/10"}`}
                >
                  <img src={look.thumbUrl} alt="" draggable={false} className="h-[93%] w-full object-contain object-bottom" />
                  {isAct && (
                    <span
                      key={`${activeIdx}-${timerEpoch}-${paused}`}
                      style={{ backgroundColor: active.accentColor, animation: shouldAutoPlay ? `skProgress ${HERO_AUTOPLAY_MS}ms linear forwards` : "none" }}
                      className="absolute bottom-0 left-0 h-[3px] w-full origin-left"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </section>

      {/* Verified Shopping Drawer */}
      {drawerLook && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex justify-end">
          <div className="fixed inset-0 bg-black/70" onClick={() => setDrawerLook(null)} />
          <div className="relative z-10 w-full max-w-lg h-full bg-white text-[#111318] shadow-2xl flex flex-col">
            <div className="h-[64px] px-5 border-b border-[#E5E7EB] flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#D90429]">Look {drawerLook.num} · {drawerLook.subtitle}</p>
                <h2 className="font-outfit text-base font-bold">{drawerLook.exactMatch ? "Shop This Look" : "Similar Styles Inspired by This Look"}</h2>
              </div>
              <button type="button" onClick={() => setDrawerLook(null)} aria-label="Close look panel" className="p-2"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              <div style={{ background: `radial-gradient(80% 70% at 50% 35%, ${drawerLook.bgSecondary}, ${drawerLook.bgBase})` }} className="h-[240px] rounded-xl flex items-end justify-center p-2">
                <img src={drawerLook.cutoutUrl} alt={drawerLook.title} className="h-full w-auto object-contain object-bottom" />
              </div>
              {!drawerLook.exactMatch && drawerLook.matchDisclaimer && (
                <div className="rounded-lg bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5 text-[12px] text-[#92400E]">
                  <strong>Similar styles inspired by this look.</strong>{" "}
                  {drawerLook.matchDisclaimer.replace(/^similar styles inspired by this look\.?\s*/i, "")}
                </div>
              )}
              {drawerLook.mappedItems.map((mi) => {
                const prod = productByCode.get(mi.styleCode);
                if (!prod) return null;
                const vars = prod.variants.filter((v) => v.colour === mi.colour).sort((a, b) => compareStandardSizes(a.size, b.size));
                const activeVar = vars.find((v) => v.id === selectedVariantByCode[mi.styleCode]) || vars.find((v) => v.qtyAvailable > 0) || vars[0];
                const saved = state?.wishlistIds.includes(prod.id);
                return (
                  <div key={mi.styleCode} className="rounded-xl border border-[#E5E7EB] p-3.5 flex gap-3.5 bg-[#FAFAFA]">
                    <Link href={`/product/?slug=${encodeURIComponent(prod.slug)}&colour=${encodeURIComponent(mi.colour)}`} onClick={() => setDrawerLook(null)} className="w-20 aspect-[4/5] rounded-lg overflow-hidden bg-white shrink-0">
                      <img src={mi.verifiedImageUrl} alt={prod.title} className="w-full h-full object-cover object-top" />
                    </Link>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase mb-1 ${mi.classification === "EXACT_MATCH" ? "bg-[#DCFCE7] text-[#166534]" : "bg-[#FEF3C7] text-[#92400E]"}`}>
                            {mi.classification === "EXACT_MATCH" ? "Exact Match" : "Similar Style"}
                          </span>
                          <Link href={`/product/?slug=${encodeURIComponent(prod.slug)}&colour=${encodeURIComponent(mi.colour)}`} onClick={() => setDrawerLook(null)} className="font-outfit text-[15px] font-bold block truncate">{prod.title}</Link>
                          <p className="text-[11px] text-[#525866]">{mi.note}</p>
                        </div>
                        <p className="text-[15px] font-extrabold tabular-nums">₹{Math.round(prod.pricePaise / 100).toLocaleString("en-IN")}</p>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {vars.map((sz) => (
                          <button
                            key={sz.id} type="button" disabled={sz.qtyAvailable <= 0}
                            onClick={() => setSelectedVariantByCode((p) => ({ ...p, [mi.styleCode]: sz.id }))}
                            className={`min-w-[32px] h-7 px-2 text-[11px] font-bold rounded border ${activeVar?.id === sz.id ? "bg-[#09090B] text-white border-[#09090B]" : sz.qtyAvailable <= 0 ? "bg-[#F3F4F6] text-[#9CA3AF] line-through" : "bg-white border-[#D1D5DB]"}`}
                          >
                            {sz.size}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button" disabled={!activeVar || activeVar.qtyAvailable <= 0}
                          onClick={() => { if (activeVar) { addToBag(activeVar.id, 1); setAddedCode(mi.styleCode); setTimeout(() => setAddedCode(null), 1500); } }}
                          className="h-8 px-3 rounded-md bg-[#09090B] text-white text-[11px] font-bold uppercase inline-flex items-center gap-1 hover:bg-[#D90429] disabled:opacity-40"
                        >
                          {addedCode === mi.styleCode ? <><Check className="w-3.5 h-3.5" /> Added</> : <><Plus className="w-3.5 h-3.5" /> Add to Bag</>}
                        </button>
                        <button type="button" onClick={() => toggleWishlist(prod.id)} className="h-8 w-8 rounded-md border border-[#D1D5DB] inline-flex items-center justify-center">
                          <Heart className={`w-3.5 h-3.5 ${saved ? "fill-[#D90429] text-[#D90429]" : ""}`} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
