import Image from "next/image";
import Link from "next/link";
import BrandCube from "@/components/ui/BrandCube";

export default function AuthLayout({ title, description, children }) {
  return (
    <main className="grid min-h-dvh bg-[#f9f7f4] md:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] md:gap-3 md:p-3 lg:gap-5 lg:p-5">
      <section className="flex min-w-0 flex-col px-5 py-6 sm:px-10 md:px-5 lg:px-10 xl:px-14">
        <Link href="/" className="flex w-fit items-center gap-3 rounded-md text-foreground">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
            <BrandCube />
          </span>
          <span className="text-2xl font-bold tracking-tight">sthapna.</span>
        </Link>
        <div className="mx-auto flex w-full max-w-[28rem] flex-1 flex-col justify-center py-8 sm:py-10 md:py-6 lg:py-8 [&_input:not([type=radio])]:min-h-[50px] lg:[&_input:not([type=radio])]:min-h-[53px]">
          <div className="mb-6 space-y-2">
            <h1 className="text-[2.15rem] font-bold leading-[1.12] tracking-[-0.055em] text-foreground lg:text-[clamp(2.05rem,3.2vw,3rem)]">{title}</h1>
            <p className="text-sm leading-relaxed text-muted lg:text-base">{description}</p>
          </div>
          {children}
        </div>
      </section>
      <aside className="hidden min-w-0 flex-col items-center justify-center gap-5 overflow-hidden rounded-3xl bg-primary-soft p-5 text-center md:flex lg:p-8">
        <Image src="/brand/auth-illustration.png" width={1448} height={1086}
          sizes="(min-width: 768px) 51vw, 0px"
          alt="Lavender illustration of books, a checklist, pens, and a plant"
          className="h-auto max-h-[68dvh] w-full max-w-4xl object-contain [mask-image:radial-gradient(ellipse_at_center,black_58%,transparent_79%)]" />
        <div className="space-y-2 pb-3">
          <h2 className="text-2xl font-bold tracking-tight text-foreground xl:text-4xl">
            Learn together. <span className="text-primary">Build together.</span>
          </h2>
          <p className="text-sm text-muted xl:text-base">Your classes, projects and assignments in one place.</p>
        </div>
      </aside>
    </main>
  );
}
