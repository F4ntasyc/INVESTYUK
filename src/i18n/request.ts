import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";

// Pesan inti: messages/{locale}.json. Pesan fitur dipisah per berkas di
// messages/features/{locale}/ agar tim tidak bentrok saat mengedit; namespace
// tiap berkas tidak boleh sama dengan namespace berkas lain.
async function loadMessages(locale: "id" | "en") {
  const [core, inquiry, auth, content, dashboard, dashboard2, extra, search, kerangka, beranda, jelajah, keputusan] = await Promise.all([
    import(`../../messages/${locale}.json`),
    import(`../../messages/features/${locale}/inquiry.json`),
    import(`../../messages/features/${locale}/auth.json`),
    import(`../../messages/features/${locale}/content.json`),
    import(`../../messages/features/${locale}/dashboard.json`),
    import(`../../messages/features/${locale}/dashboard2.json`),
    import(`../../messages/features/${locale}/extra.json`),
    import(`../../messages/features/${locale}/search.json`),
    import(`../../messages/features/${locale}/kerangka.json`),
    import(`../../messages/features/${locale}/beranda.json`),
    import(`../../messages/features/${locale}/jelajah.json`),
    import(`../../messages/features/${locale}/keputusan.json`),
  ]);
  return {
    ...core.default,
    ...inquiry.default,
    ...auth.default,
    ...content.default,
    ...dashboard.default,
    ...dashboard2.default,
    ...extra.default,
    ...search.default,
    ...kerangka.default,
    ...beranda.default,
    ...jelajah.default,
    ...keputusan.default,
  };
}

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = hasLocale(routing.locales, requested)
    ? requested
    : routing.defaultLocale;

  return { locale, messages: await loadMessages(locale) };
});
