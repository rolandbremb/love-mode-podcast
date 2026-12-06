import { escapeHtml, sendMail } from "@/lib/inbox";
import { siteUrl } from "@/lib/siteUrl";

/* "El mapa para volver al ruedo": the free guide the /volver-al-ruedo page gives away.
   The site emails it itself (through Resend, from Andrea's address) the moment
   someone asks, so it doesn't depend on a paid Kit plan. Andrea's copy, as written. */

export const GUIDE_PATH = "/guias/el-mapa-para-volver-al-ruedo.pdf";
const INSTAGRAM_URL = "https://www.instagram.com/lovemodepod/";

/* On the live site the PDF link is always lovemodepod.com: the project's other
   addresses (*.vercel.app) sit behind Vercel's login. Only a test on a preview
   deployment (or locally) links to its own copy, so the test checks that copy. */
export function guideUrl(host: string | null, proto: string | null) {
  if (process.env.VERCEL_ENV === "production") return `${siteUrl}${GUIDE_PATH}`;
  const trusted = host && /^(?:[\w-]+\.)*(?:lovemodepod\.com|vercel\.app)$|^localhost(?::\d+)?$/.test(host);
  const origin = trusted ? `${proto === "http" ? "http" : "https"}://${host}` : siteUrl;
  return `${origin}${GUIDE_PATH}`;
}

export async function sendGuideEmail(to: string, firstName: string, pdfUrl: string) {
  const name = firstName.trim() || "caballota";
  const paragraphs = [
    "Mi consejo: no intentes hacerlo todo esta semana. Elige un solo lugar de la lista y un solo paso. Con eso basta para empezar.",
    "Y cuéntame en Instagram (@lovemodepod) cuál elegiste. Me encanta leerlas.",
    "Ah, y ya estás en la lista de espera de Volver al Ruedo, mi curso que abre en febrero. Vas a ser de las primeras en enterarte, y con un regalito que solo tendrá la lista.",
    "A las probabilidades hay que ayudarlas a encontrarnos.",
  ];

  const p = (html: string) => `<p style="margin:0 0 18px">${html}</p>`;
  const instagram = `<a href="${INSTAGRAM_URL}" style="color:#e5482a;font-weight:bold">@lovemodepod</a>`;
  const html = `<!DOCTYPE html>
<html lang="es">
  <body style="margin:0;padding:0;background:#fff5e6">
    <div style="display:none;max-height:0;overflow:hidden">Aquí está, como te prometí.</div>
    <div style="max-width:560px;margin:0 auto;padding:32px 24px;font-family:Arial,Helvetica,sans-serif;font-size:17px;line-height:1.6;color:#2d1530">
      ${p(`¡Hola, ${escapeHtml(name)}!`)}
      ${p("Aquí está tu mapa para volver al ruedo:")}
      <p style="margin:0 0 26px">
        <a href="${escapeHtml(pdfUrl)}" style="display:inline-block;background:#ff6339;color:#2d1530;font-weight:bold;text-decoration:none;padding:14px 26px;border-radius:999px">Descargar la guía</a>
      </p>
      ${p(paragraphs[0])}
      ${p(escapeHtml(paragraphs[1]).replace("@lovemodepod", instagram))}
      ${p(paragraphs[2])}
      ${p(`<em>${paragraphs[3]}</em>`)}
      <p style="margin:0">Con amor, Andrea<br>Tu love &amp; dating bestie</p>
    </div>
  </body>
</html>`;

  const text = [
    `¡Hola, ${name}!`,
    `Aquí está tu mapa para volver al ruedo: ${pdfUrl}`,
    ...paragraphs,
    "Con amor, Andrea\nTu love & dating bestie",
  ].join("\n\n");

  return sendMail({ to: [to], subject: "Tu mapa para volver al ruedo 🗺️", html, text });
}
