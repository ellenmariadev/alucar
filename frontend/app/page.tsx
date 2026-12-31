export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center bg-background px-md py-xl text-foreground sm:px-lg sm:py-2xl">
      <section className="w-full max-w-2xl rounded-lg border border-white-20 bg-surface p-lg sm:p-xl">
        <span className="inline-flex rounded-full bg-accent/15 px-sm py-xs text-body-sm font-bold uppercase tracking-[0.2em] text-accent">
          ALUCAR
        </span>
        <h1 className="mt-md text-foreground">Mobilidade com uma experiência simples e segura.</h1>
        <p className="mt-sm max-w-lg text-body-lg font-regular text-muted-subtle">
          Aluguel de veículos com agilidade, transparência e pagamento integrado.
        </p>
      </section>
    </main>
  );
}
