import Image from "next/image";
import { cn } from "@/lib/utils";

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <Image
        src="/icons/logo.svg"
        alt=""
        width={42}
        height={42}
        unoptimized
        className="size-10 shrink-0"
      />
      <Image
        src="/icons/brand.svg"
        alt="ALUCAR"
        width={103}
        height={18}
        unoptimized
        className="h-[18px] w-auto shrink-0"
      />
    </span>
  );
}
