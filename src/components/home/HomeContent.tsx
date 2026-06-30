'use client';

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight, Star, Truck, ShieldCheck, Ruler } from "lucide-react";
import { useLanguageStore } from "@/store/useLanguageStore";
import { translations } from "@/lib/i18n";
import { Testimonials } from "./Testimonials";
import { ProjectGallery } from "./ProjectGallery";

interface HomeContentProps {
  // No props needed anymore as we removed featured products
}

export function HomeContent({ }: HomeContentProps) {
  const { language } = useLanguageStore();
  const t = translations[language];

  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden bg-zinc-950 text-white">
        {/* Abstract Background */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/80 z-10" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-gold/20 via-zinc-900 to-black opacity-60" />
        </div>

        <div className="container relative z-20 px-4 text-center space-y-8 animate-in fade-in zoom-in duration-1000 pt-20">
          <div className="inline-block px-4 py-1.5 border border-gold/30 rounded-full bg-black/40 backdrop-blur-md text-gold text-sm font-medium tracking-[0.2em] uppercase mb-4 shadow-lg shadow-gold/10">
            {t.hero.premiumInnerMaterials}
          </div>
          <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold font-heading tracking-tight leading-tight stroke-zinc-950 drop-shadow-sm">
            {t.hero.title}
          </h1>
          
          <p className="text-xl md:text-2xl text-zinc-300 max-w-2xl mx-auto font-light leading-relaxed">
            {t.hero.subtitle}
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Button asChild size="lg" className="rounded-full bg-gold hover:bg-gold/90 text-white px-8 text-lg font-semibold h-12 shadow-lg shadow-gold/20 transition-all hover:scale-105">
              <Link href="/products">
                {t.hero.exploreProducts} <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>

          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 bg-white dark:bg-zinc-950">
        <div className="container mx-auto px-4">
          <div className="text-center mb-16 space-y-4">
            <h2 className="text-4xl font-bold font-heading tracking-tight">{t.home.features.title}</h2>
            <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
              {t.home.features.subtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="group p-8 rounded-3xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 hover:border-gold/30 hover:shadow-[0_8px_30px_-12px_rgba(212,175,55,0.15)] transition-all duration-500">
              <div className="w-14 h-14 bg-white dark:bg-zinc-800 rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform duration-500">
                <ShieldCheck className="w-7 h-7 text-gold" />
              </div>
              <h3 className="text-xl font-bold mb-3 font-heading">{t.home.features.premiumQuality}</h3>
              <p className="text-muted-foreground leading-relaxed">
                {t.home.features.premiumQualityDesc}
              </p>
            </div>

            <div className="group p-8 rounded-3xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 hover:border-gold/30 hover:shadow-[0_8px_30px_-12px_rgba(212,175,55,0.15)] transition-all duration-500 relative overflow-hidden">
               <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
                 <Ruler className="w-24 h-24 rotate-12" />
               </div>
              <div className="w-14 h-14 bg-white dark:bg-zinc-800 rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform duration-500 relative z-10">
                <Ruler className="w-7 h-7 text-gold" />
              </div>
              <h3 className="text-xl font-bold mb-3 font-heading relative z-10">{t.home.features.customCuts}</h3>
              <p className="text-muted-foreground leading-relaxed relative z-10">
                {t.home.features.customCutsDesc}
              </p>
            </div>

            <div className="group p-8 rounded-3xl bg-zinc-50 dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 hover:border-gold/30 hover:shadow-[0_8px_30px_-12px_rgba(212,175,55,0.15)] transition-all duration-500">
              <div className="w-14 h-14 bg-white dark:bg-zinc-800 rounded-2xl flex items-center justify-center mb-6 shadow-sm group-hover:scale-110 transition-transform duration-500">
                <Truck className="w-7 h-7 text-gold" />
              </div>
              <h3 className="text-xl font-bold mb-3 font-heading">{t.home.features.sustainable}</h3>
              <p className="text-muted-foreground leading-relaxed">
                {t.home.features.sustainableDesc}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <Testimonials />

      {/* Project Gallery */}
      <ProjectGallery />
    </div>
  );
}
