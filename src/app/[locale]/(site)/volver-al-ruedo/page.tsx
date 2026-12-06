import type { Metadata, ResolvingMetadata } from "next";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import GuideSignupForm from "@/components/forms/GuideSignupForm";
import { Heart } from "@/components/postal/Doodles";

/* "El mapa para volver al ruedo": Andrea's free guide, which also puts readers on
   the Volver al ruedo course waitlist. Most visitors come from Instagram on a phone,
   so the page asks for one thing only (the menu and pop-up stay out of the way) and
   repeats the form at the end. Spanish only: /en/volver-al-ruedo redirects here.
   ?fuente=instagram (the ManyChat link) tags signups "Fuente: Instagram". */

const PATH = "/volver-al-ruedo";

export async function generateMetadata(
  { params }: { params: Promise<{ locale: string }> },
  parent: ResolvingMetadata
): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "volverAlRuedo" });
  const og = (await parent).openGraph;
  const title = t("metaTitle");
  const description = t("subtitle");
  const image = { url: "/images/volver-al-ruedo/guia-portada.jpg", width: 900, height: 1165, alt: t("coverAlt") };
  return {
    title,
    description,
    alternates: { canonical: `/es${PATH}` },
    openGraph: { type: "website", title, description, siteName: og?.siteName ?? undefined, locale: "es", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image.url] },
  };
}

export default async function VolverAlRuedoPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ fuente?: string }>;
}) {
  const { locale } = await params;
  const { fuente } = await searchParams;
  const t = await getTranslations({ locale, namespace: "volverAlRuedo" });
  const source = fuente === "instagram" ? "instagram" : "volver";
  const forItems = t.raw("forItems") as string[];
  const insideItems = t.raw("insideItems") as { bold: string; rest: string }[];

  return (
    <div className="bg-cream [--airmail-gap:#fff5e6] [--stamp-cut:#fff5e6]">
      {/* ===== HERO + FORM ===== */}
      <section className="page-container grid gap-10 pb-16 pt-8 sm:pt-12 md:grid-cols-[7fr_5fr] md:items-center md:gap-14 md:pb-24 lg:gap-20">
        <div className="flex flex-col gap-5">
          <p className="self-start rounded-full bg-tangerine px-3.5 py-1.5 text-sm font-semibold tracking-[0.08em]">{t("eyebrow")}</p>
          <h1 className="max-w-[14ch] font-display text-[clamp(2.75rem,8vw,4.75rem)] leading-[0.98] tracking-[-0.03em] motion-safe:animate-rise">
            {t("title")}
          </h1>
          <p className="max-w-[34rem] text-lg leading-relaxed sm:text-[1.1875rem]">{t("subtitle")}</p>
          <div className="mt-2 max-w-[30rem] rounded-md bg-white p-6 shadow-postal sm:p-8">
            <GuideSignupForm source={source} id="hero" />
          </div>
        </div>
        <div className="mx-auto w-full max-w-[16rem] sm:max-w-[20rem] md:max-w-none">
          <div className="stamp rotate-2">
            <Image
              src="/images/volver-al-ruedo/guia-portada.jpg"
              alt={t("coverAlt")}
              width={900}
              height={1165}
              priority
              sizes="(min-width: 768px) 40vw, 20rem"
              className="h-auto w-full"
            />
          </div>
        </div>
      </section>

      {/* ===== WHO IT'S FOR ===== */}
      <section className="bg-bubblegum py-16 md:py-24">
        <div className="page-container flex flex-col gap-8">
          <h2 className="font-display text-[clamp(2.25rem,5vw,3.25rem)] leading-[1.02] tracking-[-0.02em]">{t("forTitle")}</h2>
          <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5">
            {forItems.map((item) => (
              <li key={item} className="flex items-start gap-3 rounded-md bg-cream p-5 text-lg leading-snug">
                <Heart className="mt-0.5 h-6 w-6 shrink-0" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ===== WHAT'S INSIDE ===== */}
      <section className="page-container flex flex-col gap-8 py-16 md:py-24">
        <h2 className="font-display text-[clamp(2.25rem,5vw,3.25rem)] leading-[1.02] tracking-[-0.02em]">{t("insideTitle")}</h2>
        <ol className="flex flex-col gap-5">
          {insideItems.map((item, index) => (
            <li key={item.bold} className="flex items-baseline gap-4 text-lg leading-snug sm:text-[1.1875rem]">
              <span className="w-9 shrink-0 font-display text-[1.75rem] leading-none text-tangerine-ink" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span>
                <strong className="font-semibold">{item.bold}</strong> {item.rest}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* ===== ABOUT ANDREA ===== */}
      <section className="page-container grid items-center gap-8 pb-16 md:grid-cols-[5fr_7fr] md:gap-14 md:pb-24">
        <div className="mx-auto w-full max-w-[22rem] md:max-w-none">
          <div className="stamp -rotate-2">
            <Image
              src="/images/volver-al-ruedo/andrea.jpg"
              alt={t("aboutAlt")}
              width={800}
              height={618}
              sizes="(min-width: 768px) 40vw, 22rem"
              className="h-auto w-full"
            />
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <h2 className="font-display text-[clamp(2.25rem,5vw,3.25rem)] leading-[1.02] tracking-[-0.02em]">{t("aboutTitle")}</h2>
          <p className="max-w-[36rem] text-lg leading-relaxed sm:text-[1.1875rem]">
            {t.rich("aboutBody", { i: (chunks) => <em>{chunks}</em> })}
          </p>
        </div>
      </section>

      {/* ===== THE COURSE THAT'S COMING ===== */}
      <section className="bg-tangerine py-16 md:py-24">
        <div className="page-container flex flex-col gap-4">
          <h2 className="font-display text-[clamp(2.25rem,5vw,3.25rem)] leading-[1.02] tracking-[-0.02em]">{t("courseTitle")}</h2>
          <p className="max-w-[44rem] text-lg leading-relaxed sm:text-[1.1875rem]">{t("courseBody")}</p>
        </div>
      </section>

      {/* ===== CLOSING: THE FORM AGAIN ===== */}
      <section className="page-container flex flex-col items-center gap-5 py-16 text-center md:py-24">
        <p className="max-w-[22ch] font-hand text-[clamp(1.75rem,4.5vw,2.5rem)] leading-tight text-tangerine-ink">{t("closingTitle")}</p>
        <h2 className="font-display text-[clamp(2rem,4.5vw,2.75rem)] leading-tight tracking-[-0.02em]">{t("closingBody")}</h2>
        <div className="mt-2 w-full max-w-[30rem] rounded-md bg-white p-6 text-left shadow-postal sm:p-8">
          <GuideSignupForm source={source} id="closing" />
        </div>
      </section>
    </div>
  );
}
