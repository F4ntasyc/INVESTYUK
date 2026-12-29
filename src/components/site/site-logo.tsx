import Image from "next/image";
import { isSvg } from "@/components/site/container";
import { images } from "@/config/images";
import { Link } from "@/i18n/navigation";

/** Logo + nama merek, dipakai navbar dan footer. */
export function SiteLogo({ label, priority = false }: { label: string; priority?: boolean }) {
  return (
    <Link href="/" aria-label={label} className="nav-logo">
      {/* Ikon dekoratif: nama tautan berasal dari aria-label + teks merek. */}
      <Image
        src={images.logo.src}
        alt=""
        width={images.logo.width}
        height={images.logo.height}
        unoptimized={isSvg(images.logo.src)}
        priority={priority}
      />
      INVESTYUK
    </Link>
  );
}
