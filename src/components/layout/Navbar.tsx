'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession, signOut } from 'next-auth/react';
import { cn } from '@/lib/utils';
import { useCartStore } from '@/store/useCartStore';
import { AuthModal } from '@/components/auth/AuthModal';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Menu, ShoppingCart, User, Search, X, LogOut, Package, LayoutDashboard } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguageStore } from '@/store/useLanguageStore';
import { translations } from '@/lib/i18n';

export function Navbar() {
  const { language, toggleLanguage } = useLanguageStore();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const cartItems = useCartStore((state) => state.items);
  const cartCount = cartItems.reduce((acc, item) => acc + item.quantity, 0);

  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  if (!isMounted) {
    return (
      <header className="fixed top-0 left-0 right-0 z-50 bg-transparent h-20 border-b border-transparent">
        <div className="container mx-auto px-4 h-full flex items-center justify-between">
           {/* Static Logo for SSR */}
           <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gold rounded-sm rotate-3 flex items-center justify-center">
              <span className="text-white font-bold text-xl">G</span>
            </div>
            <span className="text-xl font-bold font-sans tracking-tight text-foreground">
              GesanGplex
            </span>
          </div>
        </div>
      </header>
    );
  }

  const isAuth = status === 'authenticated';
  const isAdmin = session?.user?.role === 'admin';

  // Determine if the header should be dark (light text) or light (dark text) based on route and scroll
  const isDarkPage = pathname === '/' || pathname === '/custom-cuts' || pathname === '/products';
  const isTransparent = !isScrolled && isDarkPage;
  
  // Text color classes
  const textColorClass = isTransparent ? 'text-white' : 'text-foreground';
  const mutedTextColorClass = isTransparent ? 'text-zinc-300' : 'text-muted-foreground';

  const t = translations[language].nav;
  const tCommon = translations[language].common;

  return (
    <>
      <header
        className={cn(
          'fixed top-0 left-0 right-0 z-50 transition-all duration-300 border-b border-transparent',
          isScrolled
            ? 'bg-white/80 dark:bg-zinc-950/80 backdrop-blur-md shadow-sm border-zinc-200/20 dark:border-white/10'
            : 'bg-transparent'
        )}
      >
        <div className="container mx-auto px-4 h-20 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group">
            <div className="w-10 h-10 bg-gold rounded-sm rotate-3 group-hover:rotate-6 transition-transform flex items-center justify-center">
              <span className="text-white font-bold text-xl">G</span>
            </div>
            <span className={cn("text-xl font-bold font-sans tracking-tight group-hover:text-gold transition-colors", textColorClass)}>
              GesanGplex
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8">
            {[
              { href: '/', label: t.home },
              { href: '/products', label: t.products },
              { href: '/about', label: t.about },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  'text-sm font-medium transition-colors hover:text-gold relative py-1',
                  pathname === link.href ? 'text-gold' : mutedTextColorClass
                )}
              >
                {link.label}
                {pathname === link.href && (
                  <motion.div
                    layoutId="navbar-underline"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-gold"
                  />
                )}
              </Link>
            ))}
          </nav>

          {/* Icons & Actions */}
          <div className="flex items-center gap-4">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={toggleLanguage}
              className={cn("hidden md:flex gap-2 hover:text-gold hover:bg-gold/10 font-medium cursor-pointer", textColorClass)}
            >
              <div className={cn("flex items-center gap-1.5 transition-opacity duration-300", language === 'en' ? "opacity-100" : "opacity-30")}>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 30" className="w-5 h-3.5 rounded-sm object-cover shadow-sm">
                  <clipPath id="s">
                    <path d="M0,0 v30 h60 v-30 z"/>
                  </clipPath>
                  <clipPath id="t">
                    <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z"/>
                  </clipPath>
                  <g clipPath="url(#s)">
                    <path d="M0,0 v30 h60 v-30 z" fill="#012169"/>
                    <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6"/>
                    <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#t)" stroke="#C8102E" strokeWidth="4"/>
                    <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10"/>
                    <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6"/>
                  </g>
                </svg>
                <span className="text-xs">EN</span>
              </div>
              <span className="opacity-30">|</span>
              <div className={cn("flex items-center gap-1.5 transition-opacity duration-300", language === 'id' ? "opacity-100" : "opacity-50 hover:opacity-100")}>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2" className="w-5 h-3.5 rounded-sm object-cover shadow-sm ring-1 ring-white/10">
                  <rect width="3" height="2" fill="#fff"/>
                  <rect width="3" height="1" fill="#FF0000"/>
                </svg>
                <span className="text-xs">ID</span>
              </div>
            </Button>

            <Link href="/cart">
              <Button variant="ghost" size="icon" className={cn("relative hover:text-gold hover:bg-gold/10", textColorClass)}>
                <ShoppingCart className="w-5 h-5" />
                <AnimatePresence>
                  {cartCount > 0 && (
                    <motion.span
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      className="absolute -top-1 -right-1 w-4 h-4 bg-gold text-[10px] font-bold text-white flex items-center justify-center rounded-full"
                    >
                      {cartCount}
                    </motion.span>
                  )}
                </AnimatePresence>
              </Button>
            </Link>

            {/* User Dropdown or Sign In */}
            {isMounted && isAuth ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full ring-2 ring-transparent hover:ring-gold/50 transition-all">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={session?.user?.image || ''} alt={session?.user?.name || ''} />
                      <AvatarFallback className="bg-gold/10 text-gold font-bold">
                        {session?.user?.name?.[0]?.toUpperCase() || 'U'}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <DropdownMenuLabel className="font-normal">
                    <div className="flex flex-col space-y-1">
                      <p className="text-sm font-medium leading-none">{session?.user?.name}</p>
                      <p className="text-xs leading-none text-muted-foreground">
                        {session?.user?.email}
                      </p>
                    </div>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {isAdmin && (
                    <DropdownMenuItem asChild>
                      <Link href="/admin/dashboard" className="cursor-pointer">
                        <LayoutDashboard className="mr-2 h-4 w-4" />
                        {t.adminDashboard}
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <Link href="/orders" className="cursor-pointer">
                      <Package className="mr-2 h-4 w-4" />
                      {t.myOrders}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="text-red-600 focus:text-red-600 cursor-pointer"
                    onClick={() => signOut()}
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    {tCommon.signOut}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button onClick={() => setIsAuthModalOpen(true)} className="bg-gold hover:bg-gold/90 text-white rounded-full px-6 shadow-lg shadow-gold/20 hidden md:flex">
                {t.signIn}
              </Button>
            )}

            {/* Mobile Menu Trigger */}
            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="w-6 h-6" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-[300px] border-l-border/10">
                <SheetHeader className="sr-only">
                  <SheetTitle>Mobile Menu</SheetTitle>
                </SheetHeader>
                <div className="flex flex-col gap-8 mt-8">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gold rounded-md flex items-center justify-center">
                      <span className="text-white font-bold">G</span>
                    </div>
                    <span className="text-lg font-bold">GesanGplex</span>
                  </div>

                  <nav className="flex flex-col gap-4">
                    {[
                      { href: '/', label: t.home },
                      { href: '/products', label: t.products },
                      { href: '/about', label: t.about },
                    ].map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={cn(
                          'text-lg font-medium transition-colors hover:text-gold',
                          pathname === link.href ? 'text-gold' : 'text-muted-foreground'
                        )}
                      >
                        {link.label}
                      </Link>
                    ))}
                  </nav>

                  {!isAuth && (
                    <Button
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setIsAuthModalOpen(true);
                      }}
                      className="bg-gold hover:bg-gold/90 text-white w-full"
                    >
                      {t.signIn}
                    </Button>
                  )}
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      {/* Auth Modal */}
      <AuthModal isOpen={isAuthModalOpen} onOpenChange={setIsAuthModalOpen} />
    </>
  );
}
