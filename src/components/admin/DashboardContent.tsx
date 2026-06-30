'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, ShoppingCart, DollarSign, Users } from "lucide-react";
import { formatCurrency } from "@/lib/utils";
import { useLanguageStore } from "@/store/useLanguageStore";
import { translations } from "@/lib/i18n";

interface DashboardContentProps {
  productCount: number;
  orderCount: number;
  totalRevenue: number;
}

export function DashboardContent({ productCount, orderCount, totalRevenue }: DashboardContentProps) {
  const { language } = useLanguageStore();
  const t = translations[language].admin;

  const stats = [
    {
      title: t.totalRevenue,
      value: formatCurrency(totalRevenue),
      icon: DollarSign,
      desc: `+20.1% ${t.fromLastMonth}`
    },
    {
      title: t.orders,
      value: orderCount,
      icon: ShoppingCart,
      desc: `+180.1% ${t.fromLastMonth}`
    },
    {
      title: t.products,
      value: productCount,
      icon: Package,
      desc: `+19% ${t.fromLastMonth}`
    },
    {
      title: t.activeUsers,
      value: "12",
      icon: Users,
      desc: `+201 ${t.sinceLastHour}`
    }
  ];

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold font-heading">{t.dashboard}</h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <Card key={i}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {stat.title}
              </CardTitle>
              <stat.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground">
                {stat.desc}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>{t.overview}</CardTitle>
          </CardHeader>
          <CardContent className="pl-2">
             <div className="h-[200px] flex items-center justify-center text-muted-foreground">
               {t.chartPlaceholder}
             </div>
          </CardContent>
        </Card>
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>{t.recentSales}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
               <p className="text-sm text-muted-foreground text-center py-8">{t.noRecentSales}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
