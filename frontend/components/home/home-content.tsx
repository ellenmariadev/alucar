"use client";

import Link from "next/link";
import { useAuth } from "@/components/auth/auth-provider";
import { UserMenu } from "@/components/auth/user-menu";
import { Brand } from "@/components/shared/brand";

export function HomeContent() {
  const { user } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-white-20 bg-surface">
        <div className="mx-auto flex max-w-content items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
          <Link href="/" aria-label="ALUCAR home">
            <Brand />
          </Link>
          <UserMenu />
        </div>
      </header>
      <div className="mx-auto max-w-content px-4 py-8 sm:px-6 lg:px-8">
        <h1>Welcome, {user.name}</h1>
        <p className="mt-2 text-body text-muted-foreground">You are signed in as {user.email}.</p>
      </div>
    </main>
  );
}
