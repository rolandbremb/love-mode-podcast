import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  compiler: {
    styledComponents: true,
  },
  async redirects() {
    return [
      // The first love journey stop was renamed; keep its old address working
      {
        source: "/:locale(es|en)/love-journey/empezando-a-salir",
        destination: "/:locale/love-journey/en-mi-dating-era",
        permanent: true,
      },
      // The old Volver al ruedo waitlist link (/lista?lista=volver) now opens the guide
      // page; the query string (including ?fuente=instagram) carries over
      {
        source: "/:locale(es|en)/lista",
        has: [{ type: "query", key: "lista", value: "volver" }],
        destination: "/es/volver-al-ruedo",
        permanent: false,
      },
      // The guide and the course are in Spanish only, for now
      {
        source: "/en/volver-al-ruedo",
        destination: "/es/volver-al-ruedo",
        permanent: false,
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
};

export default withNextIntl(nextConfig);
