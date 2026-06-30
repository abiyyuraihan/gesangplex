import { HomeContent } from "@/components/home/HomeContent";

// Revalidate data every hour
export const revalidate = 3600;

export default async function Home() {
  return <HomeContent />;
}
