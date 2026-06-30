'use client';

import Link from 'next/link';
import { Facebook, Instagram, Twitter } from 'lucide-react';
import { useLanguageStore } from '@/store/useLanguageStore';
import { translations } from '@/lib/i18n';

export function Footer() {
  const { language } = useLanguageStore();
  const t = translations[language].footer;
  const common = translations[language].common;

  return (
    <footer className="bg-matte-black text-white py-12 border-t border-zinc-800">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-8 h-8 bg-gold rounded-sm flex items-center justify-center">
                <span className="text-white font-bold text-lg">G</span>
              </div>
              <span className="text-xl font-bold font-sans tracking-tight text-white">
                GesanGplex
              </span>
            </Link>
            <p className="text-zinc-400 text-sm leading-relaxed">
              {t.brandDesc}
            </p>
          </div>

          {/* Links */}
          <div>
            <h3 className="font-bold text-gold mb-4 uppercase text-sm tracking-wider">{t.headers.shop}</h3>
            <ul className="space-y-2 text-zinc-400 text-sm">
              <li><Link href="/products" className="hover:text-white transition-colors">{t.links.allProducts}</Link></li>
              <li><Link href="/products" className="hover:text-white transition-colors">{t.links.allProducts}</Link></li>
              <li><Link href="/collections" className="hover:text-white transition-colors">{t.links.collections}</Link></li>
              <li><Link href="/sale" className="hover:text-white transition-colors">{t.links.sale}</Link></li>
            </ul>
          </div>

          {/* Support */}
          <div>
            <h3 className="font-bold text-gold mb-4 uppercase text-sm tracking-wider">{t.headers.support}</h3>
            <ul className="space-y-2 text-zinc-400 text-sm">
              <li><Link href="/about" className="hover:text-white transition-colors">{t.links.about}</Link></li>
              <li><Link href="/contact" className="hover:text-white transition-colors">{t.links.contact}</Link></li>
              <li><Link href="/faq" className="hover:text-white transition-colors">{t.links.faq}</Link></li>
              <li><Link href="/shipping" className="hover:text-white transition-colors">{t.links.shipping}</Link></li>
            </ul>
          </div>

          {/* Newsletter */}
          <div>
            <h3 className="font-bold text-gold mb-4 uppercase text-sm tracking-wider">{t.headers.social}</h3>
            <div className="flex gap-4 mb-4">
              <Link href="#" className="w-10 h-10 bg-zinc-900 flex items-center justify-center rounded-full hover:bg-gold hover:text-white transition-all">
                <Instagram className="w-5 h-5" />
              </Link>
              <Link href="#" className="w-10 h-10 bg-zinc-900 flex items-center justify-center rounded-full hover:bg-gold hover:text-white transition-all">
                <Facebook className="w-5 h-5" />
              </Link>
              <Link href="#" className="w-10 h-10 bg-zinc-900 flex items-center justify-center rounded-full hover:bg-gold hover:text-white transition-all">
                <Twitter className="w-5 h-5" />
              </Link>
            </div>
            <p className="text-zinc-500 text-xs">
              {common.copyright}
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
