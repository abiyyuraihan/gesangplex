'use client';

import { useLanguageStore } from "@/store/useLanguageStore";
import { translations } from "@/lib/i18n";
import { Quote, Star } from "lucide-react";

export function Testimonials() {
  const { language } = useLanguageStore();
  const t = translations[language];

  // Static testimonials data with Indonesian names and content
  const testimonials = [
    {
      id: 1,
      name: "Budi Santoso",
      role: "Interior Designer",
      content: "Kualitas plywood dari Gesangplex sangat luar biasa. Potongannya presisi dan sangat membantu mempercepat proses kerja kami di workshop. Highly recommended!",
      rating: 5,
    },
    {
      id: 2,
      name: "Siti Rahmawati",
      role: "Pemilik Rumah",
      content: "Saya memesan custom cut untuk rak dinding rumah. Hasilnya sangat rapi dan pelayanan tim Gesangplex sangat ramah. Pengiriman juga cepat dan aman.",
      rating: 5,
    },
    {
      id: 3,
      name: "Andi Pratama",
      role: "Kontraktor",
      content: "Sebagai kontraktor, saya butuh supplier yang bisa diandalkan. Gesangplex selalu memberikan material terbaik dengan harga yang kompetitif. Kerjasama yang memuaskan.",
      rating: 5,
    }
  ];

  return (
    <section className="py-24 bg-zinc-900 border-y border-zinc-800">
      <div className="container mx-auto px-4">
        <div className="text-center mb-16 space-y-4">
          <h2 className="text-3xl md:text-4xl font-bold font-heading text-white">{language === 'id' ? 'Apa Kata Mereka?' : 'What They Say'}</h2>
          <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
            {language === 'id' 
              ? 'Dengar langsung pengalaman pelanggan kami yang telah membuktikan kualitas Gesangplex.' 
              : 'Hear directly from our customers who have experienced Gesangplex quality.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {testimonials.map((testimonial) => (
            <div key={testimonial.id} className="bg-black p-8 rounded-3xl border border-zinc-800 shadow-sm relative group hover:border-gold/30 hover:shadow-lg hover:shadow-gold/5 transition-all duration-300">
              <Quote className="absolute top-8 right-8 w-10 h-10 text-gold/10 group-hover:text-gold/20 transition-colors" />
              
              <div className="flex gap-1 mb-6">
                {[...Array(testimonial.rating)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-gold text-gold" />
                ))}
              </div>

              <p className="text-zinc-300 mb-8 leading-relaxed relative z-10">
                "{testimonial.content}"
              </p>

              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-zinc-800 flex items-center justify-center font-bold text-gold text-lg border border-zinc-700">
                  {testimonial.name.charAt(0)}
                </div>
                <div>
                  <h4 className="font-bold text-white">{testimonial.name}</h4>
                  <p className="text-sm text-zinc-500">{testimonial.role}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
