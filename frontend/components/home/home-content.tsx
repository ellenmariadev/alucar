import { FleetSection } from "@/components/home/fleet-section";
import { HeroSection } from "@/components/home/hero-section";
import { VehicleCatalog } from "@/components/home/vehicle-catalog";
import { Footer } from "@/components/shared/footer";

export function HomeContent() {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <main className="flex flex-1 flex-col">
        <HeroSection />
        <FleetSection />
        <VehicleCatalog />
      </main>
      <Footer />
    </div>
  );
}
