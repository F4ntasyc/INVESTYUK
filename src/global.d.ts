import type { Locale } from "@/i18n/routing";
import type core from "../messages/id.json";
import type inquiry from "../messages/features/id/inquiry.json";
import type auth from "../messages/features/id/auth.json";
import type content from "../messages/features/id/content.json";
import type dashboard from "../messages/features/id/dashboard.json";
import type dashboard2 from "../messages/features/id/dashboard2.json";
import type extra from "../messages/features/id/extra.json";
import type search from "../messages/features/id/search.json";
import type kerangka from "../messages/features/id/kerangka.json";
import type beranda from "../messages/features/id/beranda.json";
import type jelajah from "../messages/features/id/jelajah.json";
import type keputusan from "../messages/features/id/keputusan.json";

// Membuat key terjemahan dan locale bertipe (salah ketik key = error tsc).
// Berkas ID adalah acuan tipe; berkas EN harus punya key yang sama.
type Messages = typeof core &
  typeof inquiry &
  typeof auth &
  typeof content &
  typeof dashboard &
  typeof dashboard2 &
  typeof extra &
  typeof search &
  typeof kerangka &
  typeof beranda &
  typeof jelajah &
  typeof keputusan;

declare module "next-intl" {
  interface AppConfig {
    Locale: Locale;
    Messages: Messages;
  }
}
