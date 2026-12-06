"use server";

import { headers } from "next/headers";
import { parsePhoneNumberFromString } from "libphonenumber-js/mobile";
import type { FormState } from "@/lib/formActions";
import { guideUrl, sendGuideEmail } from "@/lib/guideEmail";

// Kit (kit.com): the "Web Love Mode" form collects every website signup and sends
// the confirmation email; tags record which emails each person asked for.
const KIT_FORM_ID = "10167084";
// The checkboxes send these values (see NewsletterForm)
const NEWSLETTER_INTERESTS = {
  news: 25642835, // Episodios y novedades
  community: 25642836, // Encuentros y comunidad
  divorce: 25642837, // Volver al ruedo
} as const;

// Which signup form someone used ("source"), recorded as a tag
const SOURCE_TAGS: Record<string, number> = {
  popup: 25644053, // Fuente: pop-up
  lista: 25644054, // Fuente: Esto apenas empieza
  instagram: 26146812, // Fuente: Instagram (?fuente=instagram, linked from ManyChat DMs)
};
// Asked for the free guide "El mapa para volver al ruedo" (and so joined the course waitlist)
const GUIDE_TAG = 26946139; // lista-espera-VAR
const WHATSAPP_CONSENT_TAG = 25644055; // WhatsApp: acepta mensajes

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function field(formData: FormData, name: string, max = 200) {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

async function kit(path: string, body: Record<string, unknown>, apiKey: string) {
  return fetch(`https://api.kit.com/v4/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Kit-Api-Key": apiKey },
    body: JSON.stringify(body),
    cache: "no-store",
  });
}

/* With an API key: create the subscriber as unconfirmed, add them to the form
   (Kit then emails them to confirm) and tag their interests. Guide signups are
   created already confirmed and skip the form, so Kit sends them no confirmation
   email: the guide email the site sends is the only one they get. */
async function subscribeWithApi(
  email: string,
  firstName: string,
  tags: number[],
  referrer: string,
  apiKey: string,
  { whatsapp, confirmed = false }: { whatsapp?: string; confirmed?: boolean } = {}
) {
  const created = await kit(
    "subscribers",
    {
      email_address: email,
      first_name: firstName || undefined,
      state: confirmed ? "active" : "inactive",
      fields: whatsapp ? { whatsapp } : undefined,
    },
    apiKey
  );
  if (!created.ok) return created.status;

  if (!confirmed) {
    const added = await kit(`forms/${KIT_FORM_ID}/subscribers`, { email_address: email, referrer }, apiKey);
    if (!added.ok) return added.status;
  }

  // A missing tag shouldn't undo the signup, so tag failures are only logged
  await Promise.all(
    tags.map(async (tagId) => {
      const tagged = await kit(`tags/${tagId}/subscribers`, { email_address: email }, apiKey);
      if (!tagged.ok) console.error(`Kit: tagging ${tagId} failed with ${tagged.status}`);
    })
  );
  return 200;
}

/* Without a working API key: Kit's public form endpoint, the same one an embedded
   Kit form posts to. The signup and confirmation email still work; tags don't. */
async function subscribeWithForm(email: string, firstName: string) {
  const res = await fetch(`https://app.kit.com/forms/${KIT_FORM_ID}/subscriptions`, {
    method: "POST",
    headers: { Accept: "application/json" },
    body: new URLSearchParams({ email_address: email, first_name: firstName }),
    cache: "no-store",
  });
  return res.ok;
}

export async function subscribeToNewsletter(formData: FormData): Promise<FormState> {
  // Bots fill every field; people never see this one
  if (field(formData, "company_website")) return { status: "success" };

  const email = field(formData, "email", 254).toLowerCase();
  const firstName = field(formData, "name", 80);
  if (!EMAIL_PATTERN.test(email)) return { status: "error", reason: "invalid" };

  // WhatsApp is optional, but a number only counts with the consent box ticked
  // The form sends it with its country code (+573001234567); it must be a real mobile number
  const phone = field(formData, "whatsapp", 40);
  const whatsappConsent = formData.get("whatsapp_consent") === "yes";
  const parsedPhone = phone ? parsePhoneNumberFromString(phone) : undefined;
  if (phone && (!parsedPhone?.isValid() || !whatsappConsent)) return { status: "error", reason: "invalid" };
  const whatsapp = parsedPhone && whatsappConsent ? parsedPhone.number : undefined;

  const interests = formData
    .getAll("interests")
    .map((value) => NEWSLETTER_INTERESTS[value as keyof typeof NEWSLETTER_INTERESTS])
    .filter(Boolean);
  const sourceTag = SOURCE_TAGS[field(formData, "source", 20)];
  // The "Volver al ruedo" box now also asks for the free guide
  const wantsGuide = interests.includes(NEWSLETTER_INTERESTS.divorce);
  const tags = [
    ...interests,
    ...(wantsGuide ? [GUIDE_TAG] : []),
    ...(sourceTag ? [sourceTag] : []),
    ...(whatsapp ? [WHATSAPP_CONSENT_TAG] : []),
  ];
  const referrer = field(formData, "page", 300) || "https://lovemodepod.com";

  let subscribed = false;
  try {
    const apiKey = process.env.KIT_API_KEY;
    if (apiKey) {
      const status = await subscribeWithApi(email, firstName, tags, referrer, apiKey, { whatsapp });
      if (status === 200) subscribed = true;
      else console.error(`Kit API signup failed with ${status}; trying the public form`);
    }
    if (!subscribed) subscribed = await subscribeWithForm(email, firstName);
  } catch (error) {
    console.error("Kit signup failed", error);
  }
  if (!subscribed) return { status: "error", reason: "failed" };

  // The signup already worked, so a failed guide email is only logged
  if (wantsGuide) await sendGuide(email, firstName).catch((error) => console.error("Guide email failed", error));
  return { status: "success" };
}

async function sendGuide(email: string, firstName: string) {
  const request = await headers();
  const host = request.get("x-forwarded-host") ?? request.get("host");
  const sent = await sendGuideEmail(email, firstName, guideUrl(host, request.get("x-forwarded-proto")));
  if (!sent) throw new Error("Resend isn't configured (RESEND_API_KEY)");
}

/* The /volver-al-ruedo page: the free guide, which also puts them on the course
   waitlist. No confirmation step: they're added to Kit as confirmed and the site
   emails them the guide straight away. The signup only counts as done once the
   guide email is on its way, since that's what the page promises. */
export async function requestGuide(formData: FormData): Promise<FormState> {
  if (field(formData, "company_website")) return { status: "success" };

  const email = field(formData, "email", 254).toLowerCase();
  const firstName = field(formData, "name", 80);
  if (!EMAIL_PATTERN.test(email)) return { status: "error", reason: "invalid" };

  const tags = [GUIDE_TAG, NEWSLETTER_INTERESTS.divorce];
  if (field(formData, "source", 20) === "instagram") tags.push(SOURCE_TAGS.instagram);

  // Kit trouble shouldn't stop the guide from arriving, so it's logged and the email still goes
  try {
    const apiKey = process.env.KIT_API_KEY;
    const status = apiKey
      ? await subscribeWithApi(email, firstName, tags, "https://lovemodepod.com/es/volver-al-ruedo", apiKey, { confirmed: true })
      : 0;
    if (status !== 200) {
      console.error(`Kit guide signup failed (${status || "no KIT_API_KEY"}); trying the public form`);
      if (!(await subscribeWithForm(email, firstName))) console.error("Kit public form signup failed too");
    }
  } catch (error) {
    console.error("Kit guide signup failed", error);
  }

  try {
    await sendGuide(email, firstName);
    return { status: "success" };
  } catch (error) {
    console.error("Guide email failed", error);
    return { status: "error", reason: "failed" };
  }
}
