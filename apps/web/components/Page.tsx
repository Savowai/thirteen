import Link from "next/link";
import type { ReactNode } from "react";

/** The wood and felt frame shared by every screen outside the table. */
export function Page({ title, children, back }: { title: string; children: ReactNode; back?: boolean }) {
  return (
    <main className="rail flex h-dvh p-3 pt-[max(0.75rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="felt flex flex-1 flex-col items-center gap-5 overflow-y-auto rounded-[2rem] px-5 py-8">
        {back && (
          <Link href="/" className="btn-ghost self-start">
            Home
          </Link>
        )}
        <h1 className="text-center font-title text-4xl font-bold tracking-wide text-gold-light drop-shadow-lg">{title}</h1>
        {children}
      </div>
    </main>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="w-full max-w-sm rounded-lg bg-black/60 px-3 py-2 text-center text-sm">
      {children}
    </p>
  );
}
