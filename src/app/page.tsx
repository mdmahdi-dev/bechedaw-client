import { Categories } from "@/components/categories";
import { FeaturedListings } from "@/components/featured-listings";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Hero } from "@/components/hero";
import { HowItWorks } from "@/components/how-it-works";

export default function Home() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <Hero />
        <Categories />
        <FeaturedListings />
        <HowItWorks />
      </main>
      <Footer />
    </>
  );
}
