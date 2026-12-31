import { prisma } from "../src/config/prisma.js";

const vehicles = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    brand: "Toyota",
    model: "Corolla",
    year: 2023,
    dailyRate: "189.90",
    description: "Sedan automático, ar-condicionado, câmbio CVT e baixo consumo.",
    imageUrl: "https://placehold.co/800x600?text=Toyota+Corolla",
    location: "São Paulo",
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    brand: "Honda",
    model: "Civic",
    year: 2022,
    dailyRate: "199.90",
    description: "Sedan esportivo com motor turbo, multimídia e câmera de ré.",
    imageUrl: "https://placehold.co/800x600?text=Honda+Civic",
    location: "Rio de Janeiro",
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    brand: "Jeep",
    model: "Compass",
    year: 2024,
    dailyRate: "259.90",
    description: "SUV completo com tração 4x2, piloto automático e teto panorâmico.",
    imageUrl: "https://placehold.co/800x600?text=Jeep+Compass",
    location: "Belo Horizonte",
  },
  {
    id: "10000000-0000-4000-8000-000000000004",
    brand: "Fiat",
    model: "Argo",
    year: 2023,
    dailyRate: "129.90",
    description: "Hatch compacto econômico, ideal para viagens urbanas.",
    imageUrl: "https://placehold.co/800x600?text=Fiat+Argo",
    location: "Curitiba",
  },
  {
    id: "10000000-0000-4000-8000-000000000005",
    brand: "Volkswagen",
    model: "T-Cross",
    year: 2024,
    dailyRate: "219.90",
    description: "SUV moderno com painel digital, conectividade e porta-malas amplo.",
    imageUrl: "https://placehold.co/800x600?text=VW+T-Cross",
    location: "Porto Alegre",
  },
  {
    id: "10000000-0000-4000-8000-000000000006",
    brand: "Hyundai",
    model: "HB20",
    year: 2022,
    dailyRate: "119.90",
    description: "Hatch leve e econômico, com direção elétrica e ar-condicionado.",
    imageUrl: "https://placehold.co/800x600?text=Hyundai+HB20",
    location: "Fortaleza",
  },
  {
    id: "10000000-0000-4000-8000-000000000007",
    brand: "Chevrolet",
    model: "Onix",
    year: 2023,
    dailyRate: "124.90",
    description: "Hatch com central multimídia, Wi-Fi nativo e ótimo custo-benefício.",
    imageUrl: "https://placehold.co/800x600?text=Chevrolet+Onix",
    location: "Salvador",
  },
  {
    id: "10000000-0000-4000-8000-000000000008",
    brand: "Renault",
    model: "Duster",
    year: 2024,
    dailyRate: "179.90",
    description: "SUV espaçoso, suspensão elevada e porta-malas de 475 litros.",
    imageUrl: "https://placehold.co/800x600?text=Renault+Duster",
    location: "Brasília",
  },
  {
    id: "10000000-0000-4000-8000-000000000009",
    brand: "Ford",
    model: "Ranger",
    year: 2023,
    dailyRate: "329.90",
    description: "Picape robusta com tração 4x4, ideal para viagens longas e trabalho.",
    imageUrl: "https://placehold.co/800x600?text=Ford+Ranger",
    location: "Manaus",
  },
  {
    id: "10000000-0000-4000-8000-000000000010",
    brand: "BYD",
    model: "Dolphin",
    year: 2025,
    dailyRate: "209.90",
    description: "Hatch elétrico com baixo custo por quilômetro e condução silenciosa.",
    imageUrl: "https://placehold.co/800x600?text=BYD+Dolphin",
    location: "Florianópolis",
  },
] as const;

async function main(): Promise<void> {
  for (const vehicle of vehicles) {
    const { id, ...data } = vehicle;

    await prisma.vehicle.upsert({
      where: { id },
      update: data,
      create: { id, ...data },
    });
  }

  console.log(`Seed completed: ${vehicles.length} vehicles available`);
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
