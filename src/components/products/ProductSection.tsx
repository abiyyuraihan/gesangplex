'use client';

import { useState } from "react";
import { ProductCard } from "./ProductCard";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  PaginationEllipsis,
} from "@/components/ui/pagination";
import { Search } from "lucide-react";
import { useLanguageStore } from "@/store/useLanguageStore";
import { translations } from "@/lib/i18n";

interface Product {
  id: string;
  name: string;
  category: string;
  description: string | null;
  basePrice: any;
  images: string[] | null;
}

interface ProductSectionProps {
  title: string;
  products: Product[];
  isCompact?: boolean;
  variant?: 'default' | 'dark';
}

const getItemsPerPage = (isCompact: boolean) => isCompact ? 10 : 6;

export function ProductSection({ title, products, isCompact = false, variant = 'default' }: ProductSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const { language } = useLanguageStore();
  const t = translations[language];

  // Filter products based on search query
  const filteredProducts = products.filter((product) =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Pagination logic
  const itemsPerPage = getItemsPerPage(isCompact);
  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedProducts = filteredProducts.slice(startIndex, startIndex + itemsPerPage);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    // Optional: Scroll to top of section
  };

  const isDark = variant === 'dark';

  return (
    <section className="space-y-8">
      {/* Header and Search */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4 flex-1 w-full justify-center md:justify-start">
           <div className={cn("h-px flex-1 md:flex-none md:w-12", isDark ? "bg-zinc-800" : "bg-zinc-200 dark:bg-zinc-800")} />
           <h2 className={cn(
             "text-2xl font-bold font-heading text-center px-4 py-2 border rounded-full whitespace-nowrap",
             isDark 
               ? "border-gold/30 bg-gold/10 text-gold" 
               : "border-gold/20 bg-gold/5 text-gold"
           )}>
            {title}
           </h2>
           <div className={cn("h-px flex-1 md:w-full", isDark ? "bg-zinc-800" : "bg-zinc-200 dark:bg-zinc-800")} />
        </div>
        
        <div className="relative w-full md:w-72">
          <Search className={cn("absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4", isDark ? "text-zinc-500" : "text-muted-foreground")} />
          <Input 
            type="text" 
            placeholder={t.admin.searchProducts} 
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1); // Reset to first page on search
            }}
            className={cn(
              "pl-9 rounded-full",
              isDark 
                ? "bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-600 focus-visible:ring-gold/30" 
                : "bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800"
            )}
          />
        </div>
      </div>

      {/* Product Grid */}
      <div className={cn(
        "grid gap-4 md:gap-6",
        isCompact 
          ? "grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5" 
          : "grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8"
      )}>
        {paginatedProducts.length > 0 ? (
          paginatedProducts.map((product) => (
            <ProductCard key={product.id} product={product} isCompact={isCompact} variant={variant} />
          ))
        ) : (
          <div className="col-span-3 text-center py-10 bg-white/50 dark:bg-zinc-900/50 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-800">
            <p className="text-muted-foreground italic">{t.products.noProducts}</p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <Pagination className={cn(isDark ? "text-zinc-400" : "")}>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious 
                href="#" 
                onClick={(e) => {
                  e.preventDefault();
                  if (currentPage > 1) handlePageChange(currentPage - 1);
                }}
                className={cn(
                  currentPage === 1 ? "pointer-events-none opacity-50" : "",
                  isDark ? "hover:bg-zinc-800 hover:text-white" : ""
                )}
              />
            </PaginationItem>
            
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
              <PaginationItem key={page}>
                <PaginationLink 
                  href="#" 
                  isActive={currentPage === page}
                  onClick={(e) => {
                    e.preventDefault();
                    handlePageChange(page);
                  }}
                  className={cn(
                    isDark && currentPage !== page ? "text-zinc-400 hover:bg-zinc-800 hover:text-white" : "",
                    isDark && currentPage === page ? "bg-zinc-800 border-zinc-700 text-white hover:bg-zinc-700" : "",
                    !isDark && currentPage === page ? "bg-zinc-900 border-zinc-900 text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900" : ""
                  )}
                >
                  {page}
                </PaginationLink>
              </PaginationItem>
            ))}

            <PaginationItem>
              <PaginationNext 
                href="#" 
                onClick={(e) => {
                  e.preventDefault();
                  if (currentPage < totalPages) handlePageChange(currentPage + 1);
                }}
                className={cn(
                  currentPage === totalPages ? "pointer-events-none opacity-50" : "",
                  isDark ? "hover:bg-zinc-800 hover:text-white" : ""
                )}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </section>
  );
}
