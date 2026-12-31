import { ProtectedRoute } from "@/components/auth/protected-route";
import { HomeContent } from "@/components/home/home-content";

export default function Home() {
  return (
    <ProtectedRoute>
      <HomeContent />
    </ProtectedRoute>
  );
}
