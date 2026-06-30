'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  Package, 
  ShoppingCart, 
  LogOut,
  Image,
  Scissors
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguageStore } from "@/store/useLanguageStore";
import { translations } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface AdminSidebarProps {
  children: React.ReactNode;
}

export function AdminSidebar({ children }: AdminSidebarProps) {
  const { language } = useLanguageStore();
  const pathname = usePathname();
  const t = translations[language].admin;
  const common = translations[language].common;

  const navItems = [
    { href: "/admin/dashboard", label: t.overview, icon: LayoutDashboard },
    { href: "/admin/products", label: t.products, icon: Package },
    { href: "/admin/orders", label: t.orders, icon: ShoppingCart },
    { href: "/admin/gallery", label: "Gallery", icon: Image },
    { href: "/admin/cutting-optimization", label: t.cuttingOptimization, icon: Scissors },
  ];

  return (
    <div className="flex min-h-screen bg-zinc-50 dark:bg-black font-sans">
      {/* Sidebar */}
      <aside className="w-64 border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 hidden md:flex flex-col">
        <div className="h-16 flex items-center px-6 border-b border-zinc-100 dark:border-zinc-800">
           <Link href="/" className="flex items-center gap-2 font-bold text-xl">
             <div className="w-8 h-8 bg-gold rounded-sm flex items-center justify-center text-white">G</div>
             <span>Admin</span>
           </Link>
        </div>

        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => {
            const isActive = pathname === item.href || (pathname.startsWith(item.href) && item.href !== '/admin/dashboard');
            
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-2 rounded-lg transition-colors",
                  isActive 
                    ? "bg-gold/10 text-gold font-medium" 
                    : "text-zinc-600 dark:text-zinc-400 hover:bg-gold/10 hover:text-gold"
                )}
              >
                <item.icon className={cn("w-5 h-5", isActive ? "text-gold" : "")} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-zinc-100 dark:border-zinc-800">
          <Button variant="ghost" className="w-full justify-start text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20">
            <LogOut className="w-4 h-4 mr-2" />
            {common.signOut}
          </Button>

          <Button 
            variant="outline" 
            className="w-full mt-4 justify-start border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400"
            onClick={useLanguageStore.getState().toggleLanguage}
          >
            <span className="mr-2 text-xs font-bold px-1.5 py-0.5 rounded bg-zinc-100 dark:bg-zinc-800">
              {language === 'en' ? 'EN' : 'ID'}
            </span>
            {language === 'en' ? 'English' : 'Indonesia'}
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col">
        <header className="h-16 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 flex items-center justify-between px-6 md:hidden">
          <span className="font-bold">Admin Panel</span>
        </header>
        <div className="flex-1 p-8 overflow-y-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
