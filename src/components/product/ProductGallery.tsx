'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { Play, Video } from 'lucide-react';
import { useLanguageStore } from '@/store/useLanguageStore';
import { translations } from '@/lib/i18n';

interface ProductGalleryProps {
  images: string[];
  video?: string | null;
  productName: string;
  category: string;
}

export function ProductGallery({ 
  images = [], 
  video, 
  productName, 
  category 
}: ProductGalleryProps) {
  const { language } = useLanguageStore();
  const t = translations[language];
  const [activeIndex, setActiveIndex] = useState(0);
  // activeIndex corresponds to:
  // 0 to images.length - 1: Images
  // images.length: Video (if exists)

  const hasVideo = !!video;
  const totalMedia = images.length + (hasVideo ? 1 : 0);
  
  const isVideoActive = hasVideo && activeIndex === images.length;
  const activeImage = !isVideoActive ? images[activeIndex] : null;

  return (
    <div className="space-y-6 lg:sticky lg:top-24 h-fit">
      {/* Main Media Display */}
      <div className="relative aspect-square md:aspect-[4/3] rounded-3xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 shadow-xl shadow-black/5">
        {isVideoActive && video ? (
          <video 
            src={video} 
            controls 
            autoPlay 
            className="absolute inset-0 w-full h-full object-contain bg-black"
          />
        ) : activeImage ? (
          <Image 
            src={activeImage} 
            alt={productName}
            fill
            className="object-cover"
            priority
            unoptimized // Bypass server optimization to avoid potential CORS/Network issues
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center text-zinc-300 dark:text-zinc-600 bg-zinc-50 dark:bg-zinc-900">
            <span className="text-lg">{t.products.productDetails.noMedia}</span>
          </div>
        )}
        
        <div className="absolute top-6 left-6 z-10">
          <Badge className="bg-gold text-white hover:bg-gold/90 border-none text-sm px-3 py-1 uppercase tracking-wider">
            {category}
          </Badge>
        </div>
      </div>
      
      {/* Thumbnails */}
      {totalMedia > 1 && (
        <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
          {/* Image Thumbnails */}
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setActiveIndex(i)}
              className={cn(
                "relative aspect-square rounded-xl overflow-hidden border-2 transition-all duration-200",
                activeIndex === i 
                  ? "border-gold ring-2 ring-gold/20" 
                  : "border-transparent hover:border-gold/50 opacity-70 hover:opacity-100"
              )}
            >
              <Image 
                src={img} 
                alt={`${productName} thumbnail ${i + 1}`} 
                fill 
                className="object-cover"
                unoptimized
              />
            </button>
          ))}

          {/* Video Thumbnail */}
          {hasVideo && video && (
             <button
              onClick={() => setActiveIndex(images.length)}
              className={cn(
                "relative aspect-square rounded-xl overflow-hidden border-2 transition-all duration-200 bg-black group flex items-center justify-center",
                activeIndex === images.length
                  ? "border-gold ring-2 ring-gold/20" 
                  : "border-transparent hover:border-gold/50 opacity-70 hover:opacity-100"
              )}
            >
              <video 
                src={video} 
                className="absolute inset-0 w-full h-full object-cover opacity-50" 
              />
              <div className="hidden lg:flex absolute inset-0 items-center justify-center bg-black/20 group-hover:bg-black/40 transition-colors">
                 <div className="w-8 h-8 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center">
                    <Play className="w-4 h-4 text-white fill-white ml-0.5" />
                 </div>
              </div>
              <Video className="lg:hidden w-6 h-6 text-white" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
