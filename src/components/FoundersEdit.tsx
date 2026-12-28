"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Heart, Plus, ShoppingBag } from "lucide-react";
import { RUNWAY_THEMES } from "@/data/hero-runway-themes";
import { compareStandardSizes } from "@/lib/catalog/size-sort";
import { useDemo } from "./DemoProvider";

const CHAPTERS = [
  { id: "racing", label: "Red Racing Look", lookId: "runway-03" },
  { id: "indigo", label: "Indigo Layer", lookId: "runway-06" },
  { id: "fleece", label: "Stealth Fleece", lookId: "runway-07" },
  { id: "burgundy", label: "Burgundy Knit", lookId: "runway-10" },
];

export function FoundersEdit() {
  const { state, addToBag, toggleWishlist } = useDemo();
  const [chapterIdx, setChapterIdx] = useState(0);
  const [selVar, setSelVar] = useState<Record<string, string>>({});
  const [addedKey, setAddedKey] = useState<string | null>(null);

  const byCode = useMemo(() => new Map((state?.products || []).map((p) => [p.styleCode, p])), [state]);
  const chapter = CHAPTERS[chapterIdx]!;
  const theme = RUNWAY_THEMES.find((t) => t.id === chapter.lookId) || RUNWAY_THEMES[2]!;
  const entries = theme.mappedItems.map((mi) => ({ mi, p: byCode.get(mi.styleCode) })).filter((x): x is { mi: (typeof theme.mappedItems)[number]; p: NonNullable<typeof state>["products"][number] } => Boolean(x.p));
  const allExact = entries.length > 0 && entries.every((e) => e.mi.classification === "EXACT_MATCH");
  const totalPaise = entries.reduce((a, b) => a + b.p.pricePaise, 0);

  if (entries.length === 0) return null;

  return (
    <section id="founders-edit" className="bg-[#09090B] text-white border-y border-white/10 scroll-mt-[110px]">
      <div className="mx-auto max-w-[1600px] px-4 md:px-8 lg:px-14 py-14 lg:py-20">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#D4B483] mb-2">Curated by Shiva</p>
            <h2 className="font-anton uppercase text-white" style={{ fontSize: "clamp(2.2rem, 4.4vw, 3.85rem)" }}>THE FOUNDER&apos;S EDIT</h2>
            <p className="mt-2 font-outfit text-[17px] text-[#CBD5E1]">Handpicked by Shiva. Styled for the streets.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {CHAPTERS.map((ch, idx) => (
              <button
                key={ch.id} type="button" onClick={() => setChapterIdx(idx)}
                className={`h-10 px-4 rounded-full text-[12px] font-semibold border ${idx === chapterIdx ? "bg-white text-[#09090B] border-white" : "bg-white/5 text-[#E2E8F0] border-white/15"}`}
              >
                {ch.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 flex flex-col">
            <div style={{ background: `radial-gradient(85% 75% at 50% 30%, ${theme.bgSecondary}, ${theme.bgBase})` }} className="relative flex-1 min-h-[460px] rounded-2xl overflow-hidden flex items-end justify-center pt-6 px-4 border border-white/10">
              <span className="absolute top-5 left-5 text-[11px] font-bold uppercase tracking-[0.18em] px-2.5 py-1 rounded-full bg-black/50 border border-white/25">Look {theme.num} · {theme.title}</span>
              <img key={theme.id} src={theme.cutoutUrl} alt={`Shiva wearing ${theme.title}`} className="h-[440px] lg:h-[560px] w-auto object-contain object-bottom sk-fade-up" />
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col justify-between gap-5">
            <div className="space-y-2 border-b border-white/10 pb-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-[#D4B483]">{theme.subtitle}</p>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${allExact ? "bg-[#166534]/30 text-[#86EFAC] border-[#22C55E]/40" : "bg-[#92400E]/30 text-[#FDE68A] border-[#F59E0B]/40"}`}>
                  {allExact ? "Exact Match" : "Similar Styles Inspired by This Look"}
                </span>
              </div>
              <h3 className="font-outfit text-2xl sm:text-3xl font-bold">{chapter.label} — {theme.title}</h3>
              <p className="text-[14px] text-[#CBD5E1] max-w-xl">{allExact ? theme.description : theme.matchDisclaimer}</p>
            </div>

            <div className="space-y-3">
              {entries.map(({ mi, p }) => {
                const key = `${chapter.id}-${mi.styleCode}`;
                const vars = p.variants.filter((v) => v.colour === mi.colour).sort((a, b) => compareStandardSizes(a.size, b.size));
                const activeVar = vars.find((v) => v.id === selVar[key]) || vars.find((v) => v.qtyAvailable > 0) || vars[0];
                const saved = state?.wishlistIds.includes(p.id);
                return (
                  <div key={key} className="rounded-xl bg-[#15181F] border border-white/12 p-3.5 flex gap-4">
                    <Link href={`/product/?slug=${encodeURIComponent(p.slug)}&colour=${encodeURIComponent(mi.colour)}`} className="w-20 sm:w-24 aspect-[4/5] rounded-lg overflow-hidden bg-[#1F242D] shrink-0">
                      <img src={mi.verifiedImageUrl} alt={p.title} className="w-full h-full object-cover object-top" />
                    </Link>
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase mr-2 ${mi.classification === "EXACT_MATCH" ? "bg-[#166534]/40 text-[#86EFAC]" : "bg-[#92400E]/40 text-[#FDE68A]"}`}>
                            {mi.classification === "EXACT_MATCH" ? "Exact Match" : "Similar Style"}
                          </span>
                          <Link href={`/product/?slug=${encodeURIComponent(p.slug)}&colour=${encodeURIComponent(mi.colour)}`} className="font-outfit text-[16px] font-bold hover:text-[#D4B483]">{p.title} — {mi.label}</Link>
                          <p className="text-[11px] text-[#94A3B8]">{mi.note}</p>
                        </div>
                        <p className="text-[16px] font-extrabold tabular-nums">₹{Math.round(p.pricePaise / 100).toLocaleString("en-IN")}</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {vars.map((sz) => (
                          <button
                            key={sz.id} type="button" disabled={sz.qtyAvailable <= 0}
                            onClick={() => setSelVar((prev) => ({ ...prev, [key]: sz.id }))}
                            className={`min-w-[32px] h-7 px-2 rounded text-[11px] font-bold border ${activeVar?.id === sz.id ? "bg-[#D90429] text-white border-[#D90429]" : sz.qtyAvailable <= 0 ? "bg-white/5 text-white/30 line-through" : "bg-white/5 text-[#E2E8F0] border-white/20"}`}
                          >
                            {sz.size}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button" disabled={!activeVar || activeVar.qtyAvailable <= 0}
                          onClick={() => { if (activeVar) { addToBag(activeVar.id, 1); setAddedKey(key); setTimeout(() => setAddedKey(null), 1500); } }}
                          className="h-8 px-3.5 rounded-md bg-white text-[#09090B] text-[11px] font-bold uppercase inline-flex items-center gap-1 hover:bg-[#D4B483] disabled:opacity-40"
                        >
                          {addedKey === key ? <><Check className="w-3.5 h-3.5" /> Added</> : <><Plus className="w-3.5 h-3.5" /> Add to Bag</>}
                        </button>
                        <button type="button" onClick={() => toggleWishlist(p.id)} className="h-8 w-8 rounded-md border border-white/20 inline-flex items-center justify-center">
                          <Heart className={`w-3.5 h-3.5 ${saved ? "fill-[#D90429] text-[#D90429]" : ""}`} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-[#191C23] border border-[#D4B483]/35 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-[#CBD5E1]">{allExact ? "Complete Outfit Price" : "Inspired Set Estimate"}</p>
                <p className="font-outfit text-2xl sm:text-3xl font-extrabold tabular-nums">₹{Math.round(totalPaise / 100).toLocaleString("en-IN")}</p>
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    for (const { mi, p } of entries) {
                      const vars = p.variants.filter((v) => v.colour === mi.colour && v.qtyAvailable > 0);
                      if (vars[0]) addToBag(vars[0].id, 1);
                    }
                  }}
                  className="h-11 px-5 rounded-md bg-[#D90429] text-white text-[12px] font-bold uppercase inline-flex items-center gap-2 hover:bg-[#B80323]"
                >
                  <ShoppingBag className="w-4 h-4" /> {allExact ? "Shop Complete Look" : "Add Inspired Set"}
                </button>
                <Link href="/men/" className="h-11 px-4 rounded-md border border-white/30 text-white text-[12px] font-bold uppercase inline-flex items-center gap-1.5">
                  Browse <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
