import { FleetSection } from "@/components/home/fleet-section";
import { HeroSection } from "@/components/home/hero-section";
import { Footer } from "@/components/shared/footer";

export function HomeContent() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="flex flex-1 flex-col">
        <HeroSection />
        <FleetSection />
        <section
          id="catalog"
          className="min-h-[45vh] flex-1 scroll-mt-24"
          aria-label="Vehicle catalog"
        />
      </main>
      <Footer />
    </div>
  );
}
