import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { BookingFlow } from "@/components/booking/booking-flow";

async function BookingPageContent({ params }: { params: Promise<{ vehicleId: string }> }) {
  const { vehicleId } = await params;

  return (
    <ProtectedRoute>
      <BookingFlow vehicleId={vehicleId} />
    </ProtectedRoute>
  );
}

export default function BookingPage({ params }: PageProps<"/booking/[vehicleId]">) {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-background">
          <Loader2 className="size-icon-lg animate-spin text-primary" aria-hidden="true" />
          <span className="sr-only">Loading reservation</span>
        </main>
      }
    >
      <BookingPageContent params={params} />
    </Suspense>
  );
}
