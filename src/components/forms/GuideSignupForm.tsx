"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { requestGuide } from "@/lib/newsletter";
import { Honeypot, useFormSubmit } from "./FormParts";
import { rememberSignup } from "./QuickSignupForm";

const INSTAGRAM_URL = "https://www.instagram.com/lovemodepod/";

/* The free guide on /volver-al-ruedo (used twice on the page): name and email,
   and the site emails the guide straight away (see requestGuide). */
export default function GuideSignupForm({ source, id }: { source: "volver" | "instagram"; id: string }) {
  const t = useTranslations("volverAlRuedo");
  const tForms = useTranslations("forms");
  const { state, pending, onSubmit } = useFormSubmit(requestGuide);
  const successRef = useRef<HTMLParagraphElement>(null);
  const error = state?.status === "error" ? state.reason : null;

  useEffect(() => {
    if (state?.status !== "success") return;
    rememberSignup();
    successRef.current?.focus();
  }, [state]);

  if (state?.status === "success") {
    return (
      <div className="flex flex-col items-start gap-3" aria-live="polite">
        <p ref={successRef} tabIndex={-1} className="font-display text-[1.75rem] leading-tight focus:outline-none">
          {t("successTitle")}
        </p>
        <p className="text-[1.0625rem] leading-relaxed text-mauve">{t("successHint")}</p>
        <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="btn-primary mt-2">
          {t("instagram")} @lovemodepod
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="relative flex flex-col gap-3.5">
      <Honeypot />
      <input type="hidden" name="source" value={source} />
      <label htmlFor={`${id}-name`} className="flex flex-col gap-1.5 text-[0.9375rem] font-semibold">
        {t("name")}
        <input id={`${id}-name`} type="text" name="name" autoComplete="given-name" maxLength={80} className="field" />
      </label>
      <label htmlFor={`${id}-email`} className="flex flex-col gap-1.5 text-[0.9375rem] font-semibold">
        {t("email")}
        <input
          id={`${id}-email`}
          type="email"
          name="email"
          autoComplete="email"
          inputMode="email"
          required
          maxLength={254}
          className="field"
        />
      </label>
      {error && (
        <p role="alert" className="rounded-2xl bg-peach px-4 py-3 text-[0.9375rem] font-semibold">
          {error === "invalid" ? tForms("errorInvalid") : tForms("errorFailed")}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="btn-tangerine mt-1 w-full !text-[1.0625rem] sm:w-auto sm:self-start disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? tForms("sending") : t("cta")}
      </button>
      <p className="text-sm leading-relaxed text-mauve">
        {t("finePrint")}{" "}
        <Link href="/privacy" className="font-semibold text-plum underline underline-offset-2">
          {t("privacy")}
        </Link>
      </p>
    </form>
  );
}
