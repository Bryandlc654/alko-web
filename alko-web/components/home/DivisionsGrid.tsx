import Image from "next/image";
import Link from "next/link";
import { DIVISIONS, groupByDivision } from "@/lib/divisions";
import { ROUTES } from "@/lib/site";
import { localizedPath, type Locale } from "@/lib/i18n";
import { HOME_COPY } from "@/lib/i18n/home";
import { localizeSector } from "@/lib/i18n/services-content";
import type { Sector } from "@/lib/types";

/**
 * Cuatro divisiones en paneles que se expanden al pasar el cursor (escritorio);
 * en móvil y tableta, tarjetas en rejilla. Propuesta 6 · V4. Cada panel lleva a su bloque de
 * /servicios y enumera sus especialidades (los servicios del panel que le corresponden).
 */
export default function DivisionsGrid({ sectors, locale = "es" }: { sectors: Sector[]; locale?: Locale }) {
  const t = HOME_COPY[locale].divisions;
  const { groups } = groupByDivision(sectors.map((sector) => localizeSector(sector, locale)));
  const specialities = (id: string) => groups.find((group) => group.division.id === id)?.sectors ?? [];

  return (
    <section id="divisiones" className="bg-paper text-ink">
      <div className="site-wrap grid grid-cols-12 items-end gap-6 pb-14 pt-24 lg:pt-36">
        <div className="col-span-12 lg:col-span-7">
          <p className="eyebrow reveal-item">{t.eyebrow}</p>
          <h2 className="reveal-item display-title mt-6 text-5xl leading-none sm:text-6xl xl:text-[5.5rem]">
            {t.titleA}
            <br />
            {t.titleB}
          </h2>
        </div>
        <p className="reveal-item col-span-12 leading-relaxed text-mid lg:col-span-4 lg:col-start-9">
          {t.text}
        </p>
      </div>

      <div className="reveal-item div-panels mx-auto grid max-w-site gap-3 px-[var(--gutter)] pb-6 sm:grid-cols-2 lg:flex lg:gap-0 lg:px-0">
        {DIVISIONS.map((division, i) => (
          <Link
            key={division.id}
            href={`${localizedPath(ROUTES.sectors, locale)}#${division.id}`}
            aria-label={`${t.explore} ${division.name}`}
            className={`div-panel group relative aspect-[4/5] overflow-hidden bg-ink text-paper sm:aspect-[3/4] lg:aspect-auto ${
              i < DIVISIONS.length - 1 ? "lg:border-r lg:border-paper/20" : ""
            }`}
          >
            <Image
              src={division.image}
              alt=""
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 60vw"
              className="object-cover transition-transform duration-[1.6s] group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-ink/10" />
            <span className="absolute left-6 top-6 text-[10px] uppercase tracking-[0.22em] text-paper/70">
              {division.num}
            </span>
            <span className="div-panel-name display-title absolute bottom-8 left-6 hidden text-3xl lg:block" aria-hidden="true">
              {division.name}
            </span>
            <div className="div-panel-body absolute inset-x-6 bottom-6 lg:bottom-8">
              <h3 className="display-title text-3xl lg:text-4xl">{division.name}</h3>
              <p className="mt-3 max-w-xs text-sm text-paper/80">{t.desc[division.id]}</p>
              {specialities(division.id).length > 0 && (
                <p className="mt-4 max-w-xs text-[10px] uppercase leading-relaxed tracking-[0.16em] text-paper/60">
                  {specialities(division.id).map((sector) => sector.title).join(" · ")}
                </p>
              )}
              <span className="mt-6 inline-flex items-center gap-3 text-[10px] uppercase tracking-[0.22em]">
                {t.exploreDivision} <span aria-hidden="true">↗</span>
              </span>
            </div>
          </Link>
        ))}
      </div>

      {/* Las imágenes de división son provisionales: no se presentan como obras ALKO (brief §3). */}
      <div className="site-wrap flex flex-col-reverse gap-4 pb-24 text-[10px] uppercase tracking-[0.12em] text-mid sm:flex-row sm:justify-between lg:pb-36">
        <span>{t.disclaimer}</span>
        <Link href={localizedPath(ROUTES.sectors, locale)} className="transition-colors hover:text-ink">
          {t.all} ↗
        </Link>
      </div>
    </section>
  );
}
