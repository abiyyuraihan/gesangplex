'use client';

import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Ruler, Palette, CheckCircle2 } from "lucide-react";
import { useLanguageStore } from "@/store/useLanguageStore";
import { translations } from "@/lib/i18n";

export default function AboutPage() {
  const { language } = useLanguageStore();
  const t = translations[language].about;
  const common = translations[language].common;

  return (
    <div className="min-h-screen bg-white dark:bg-black font-sans">
      {/* Header */}
      <section className="pt-32 pb-16 md:pt-48 md:pb-32 container mx-auto px-4 text-center">
        <Badge variant="outline" className="mb-6 border-gold text-gold uppercase tracking-widest text-xs px-3 py-1">
          {t.hero.badge}
        </Badge>
        <h1 className="text-5xl md:text-7xl font-bold font-heading mb-8 tracking-tight text-foreground">
          {t.hero.titlePrefix} <span className="text-gold italic">{t.hero.titleValues}</span> & <br className="hidden md:block" />
          {t.hero.titleMiddle} <span className="text-zinc-500 dark:text-zinc-400">{t.hero.titleExcellence}</span>.
        </h1>
        <p className="text-xl md:text-2xl text-muted-foreground max-w-3xl mx-auto leading-relaxed">
          {t.hero.description}
        </p>
      </section>

      {/* Story / Context - Dark Mode */}
      <section className="py-20 bg-zinc-900 border-y border-zinc-800">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
             <div className="space-y-6 text-lg leading-relaxed text-zinc-400">
               <h3 className="text-2xl font-bold text-white font-heading mb-4">{t.story.title}</h3>
               <p>{t.story.p1}</p>
               <p>{t.story.p2}</p>
               <div className="flex gap-12 pt-8 border-t border-zinc-800 mt-8">
                 <div>
                   <span className="block text-4xl font-bold text-gold mb-1">15k+</span>
                   <span className="text-sm uppercase tracking-wider text-white">{t.story.statProjects}</span>
                 </div>
                 <div>
                   <span className="block text-4xl font-bold text-gold mb-1">98%</span>
                   <span className="text-sm uppercase tracking-wider text-white">{t.story.statSatisfaction}</span>
                 </div>
               </div>
             </div>
             
             <div className="relative">
                <div className="aspect-[4/5] bg-zinc-800 rounded-lg overflow-hidden relative">
                   <Image 
                     src="https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?q=80&w=800&auto=format&fit=crop"
                     alt="Interior Warehouse"
                     fill
                     className="object-cover"
                   />
                </div>
                <div className="absolute -bottom-8 -left-8 bg-gold text-white p-8 rounded-lg max-w-xs shadow-xl hidden md:block">
                  <p className="font-heading text-2xl font-bold italic">
                    "{t.story.quote}"
                  </p>
                  <p className="mt-4 text-sm opacity-80">{t.story.founder}</p>
                </div>
             </div>
          </div>
        </div>
      </section>

      {/* Values */}
      <section className="py-24 container mx-auto px-4">
         <h2 className="text-3xl font-bold mb-16 text-center font-heading">{t.values.title}</h2>
         <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { title: t.values.v1Title, desc: t.values.v1Desc },
              { title: t.values.v2Title, desc: t.values.v2Desc },
              { title: t.values.v3Title, desc: t.values.v3Desc }
            ].map((value, i) => (
              <div key={i} className="p-8 border border-zinc-100 dark:border-zinc-800 rounded-2xl bg-zinc-50/50 dark:bg-zinc-900/50 hover:bg-gold/5 transition-colors">
                <h3 className="text-xl font-bold mb-4">{value.title}</h3>
                <p className="text-muted-foreground">{value.desc}</p>
              </div>
            ))}
         </div>
      </section>

      {/* Specialized Services - Dark Mode */}
      <section className="py-24 bg-black">
        <div className="container mx-auto px-4">
          <h2 className="text-3xl font-bold mb-16 text-center font-heading text-white">{t.services.title}</h2>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-5xl mx-auto">
             {/* Plywood Services */}
             <div className="bg-zinc-900 p-10 rounded-3xl border border-zinc-800 relative group hover:border-gold/30 transition-colors">
                <div className="w-14 h-14 bg-black rounded-2xl flex items-center justify-center mb-8 shadow-sm group-hover:scale-110 transition-transform duration-300 border border-zinc-800">
                  <Ruler className="w-7 h-7 text-gold" />
                </div>
                <h3 className="text-2xl font-bold mb-4 text-white">{t.services.plywood.title}</h3>
                <p className="text-zinc-400 mb-8 leading-relaxed">
                  {t.services.plywood.description}
                </p>
                <ul className="space-y-4">
                  {t.services.plywood.features.map((feature: string, i: number) => (
                    <li key={i} className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full bg-gold/10 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-4 h-4 text-gold" />
                      </div>
                      <span className="font-medium text-zinc-300">{feature}</span>
                    </li>
                  ))}
                </ul>
             </div>

             {/* Interior Services */}
             <div className="bg-zinc-900 p-10 rounded-3xl border border-zinc-800 relative group hover:border-gold/30 transition-colors">
                <div className="w-14 h-14 bg-black rounded-2xl flex items-center justify-center mb-8 shadow-sm group-hover:scale-110 transition-transform duration-300 border border-zinc-800">
                  <Palette className="w-7 h-7 text-gold" />
                </div>
                <h3 className="text-2xl font-bold mb-4 text-white">{t.services.interior.title}</h3>
                <p className="text-zinc-400 mb-8 leading-relaxed">
                  {t.services.interior.description}
                </p>
                <ul className="space-y-4">
                  {t.services.interior.features.map((feature: string, i: number) => (
                    <li key={i} className="flex items-center gap-3">
                      <div className="w-6 h-6 rounded-full bg-gold/10 flex items-center justify-center shrink-0">
                        <CheckCircle2 className="w-4 h-4 text-gold" />
                      </div>
                      <span className="font-medium text-zinc-300">{feature}</span>
                    </li>
                  ))}
                </ul>
             </div>
          </div>
        </div>
      </section>

      {/* CTA - Light Mode */}
      <section className="py-24 bg-white text-black text-center relative overflow-hidden border-t border-zinc-200">
        <div className="container mx-auto relative z-10 px-4">
          <h2 className="text-3xl md:text-5xl font-bold font-heading mb-6">{t.cta.title}</h2>
          <div className="flex flex-col md:flex-row gap-4 justify-center mt-10">
            <Button asChild size="lg" className="bg-gold hover:bg-gold/90 text-white rounded-full px-10 h-14 text-lg font-bold">
              <Link href="/products">{common.browseMaterials}</Link>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
