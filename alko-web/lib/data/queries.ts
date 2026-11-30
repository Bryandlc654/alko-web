import {
  getDbArticles,
  getDbGuides,
  getDbHomeContent,
  getDbProjects,
  getDbSectors,
  getDbSettings,
  getFeaturedProjectIds,
  getShowcaseProjectId,
} from "../db/mysql";
import {
  DEFAULT_ARTICLES,
  DEFAULT_DESCARGAS,
  DEFAULT_FABRICANTES,
  DEFAULT_FASES,
  DEFAULT_GUIDES,
  DEFAULT_HERO_SLIDES,
  DEFAULT_HOME_CONTENT,
  DEFAULT_PROJECTS,
  DEFAULT_SECTORS,
  DEFAULT_SETTINGS,
  DEFAULT_SHOWCASE_SLIDES,
  sectorSlug,
} from "../content";
import type {
  Article,
  Descarga,
  Fabricante,
  Fase,
  Guide,
  HomeContent,
  HomeData,
  Project,
  Sector,
  SiteSettings,
  Slide,
} from "../types";

/**
 * Consultas públicas de contenido.
 *
 * La fuente es la base de datos MySQL que gestiona el panel /admin. Si todavía no tiene datos
 * (o no responde), se usa el contenido por defecto de lib/content.ts.
 */

/* --------------------------------- Slides --------------------------------- */

export async function getHeroSlides(): Promise<Slide[]> {
  try {
    const dbContent = await getDbHomeContent();
    if (dbContent.heroSlides && dbContent.heroSlides.length > 0) return dbContent.heroSlides;
  } catch (err) {
    console.warn("Aviso: Error obteniendo slides de portada de MySQL:", err);
  }
  return DEFAULT_HERO_SLIDES;
}

export async function getShowcaseSlides(): Promise<Slide[]> {
  try {
    const dbContent = await getDbHomeContent();
    if (dbContent.workshopSlides && dbContent.workshopSlides.length > 0) return dbContent.workshopSlides;
  } catch (err) {
    console.warn("Aviso: Error obteniendo slides del taller de MySQL:", err);
  }
  return DEFAULT_SHOWCASE_SLIDES;
}

/* ------------------------------- Proyectos -------------------------------- */

/** Quita los proyectos ocultos y renumera los visibles (01, 02…) para que no queden huecos. */
function visibleProjects(list: Project[]): Project[] {
  return list
    .filter((p) => !p.oculto)
    .map((p, i) => ({ ...p, indice: String(i + 1).padStart(2, "0") }));
}

/** Proyectos de la web pública. El panel pasa `includeHidden` para ver también los ocultos. */
export async function getProjects({ includeHidden = false }: { includeHidden?: boolean } = {}): Promise<Project[]> {
  try {
    const dbProjects = await getDbProjects();
    if (dbProjects && dbProjects.length > 0) {
      return includeHidden ? dbProjects : visibleProjects(dbProjects);
    }
  } catch (err) {
    console.warn("Error leyendo proyectos de MySQL:", err);
  }
  return DEFAULT_PROJECTS;
}

/**
 * Proyectos de la portada: los que se hayan marcado en el módulo de proyectos (máx. 3).
 * Si aún no hay ninguno marcado, los 3 primeros.
 */
export async function getFeaturedHomeProjects(): Promise<Project[]> {
  const allProjects = await getProjects();
  try {
    const featuredIds = await getFeaturedProjectIds();
    if (featuredIds.length > 0) {
      const selected = allProjects.filter(
        (p) => featuredIds.includes(String(p.id)) || featuredIds.includes(p.slug),
      );
      if (selected.length > 0) return selected.slice(0, 3);
    }
  } catch (err) {
    console.warn("Aviso: Error filtrando proyectos destacados de home:", err);
  }
  return allProjects.slice(0, 3);
}

export async function getShowcaseProject(): Promise<Project | null> {
  try {
    const id = await getShowcaseProjectId();
    if (!id) return null;
    const allProjects = await getProjects();
    return allProjects.find((p) => String(p.id) === id || p.slug === id) ?? null;
  } catch (err) {
    console.warn("Aviso: Error obteniendo el proyecto del bloque de portada:", err);
    return null;
  }
}

export async function getProjectBySlug(
  slug: string,
  { includeHidden = false }: { includeHidden?: boolean } = {},
): Promise<Project | null> {
  try {
    const dbProjects = await getDbProjects();
    const list = includeHidden ? dbProjects : visibleProjects(dbProjects);
    const found = list.find((p) => p.slug === slug || String(p.id) === slug);
    if (found) return found;
    // Si el panel ya gestiona los proyectos, su lista manda: un proyecto eliminado no debe
    // reaparecer desde los de ejemplo.
    if (dbProjects.length > 0) return null;
  } catch (err) {
    console.warn("Error buscando proyecto en MySQL:", err);
  }
  return DEFAULT_PROJECTS.find((project) => project.slug === slug) ?? null;
}

export async function getProjectsBySector(slug: string): Promise<Project[]> {
  const all = await getProjects();
  return all.filter((p) => sectorSlug(p.servicio) === sectorSlug(slug));
}

/* -------------------------------- Sectores -------------------------------- */

export async function getSectors(): Promise<Sector[]> {
  try {
    const dbSectors = await getDbSectors();
    if (dbSectors && dbSectors.length > 0) return dbSectors;
  } catch (err) {
    console.warn("Aviso: Error obteniendo sectores de MySQL:", err);
  }
  return DEFAULT_SECTORS;
}

export async function getSectorBySlug(rawSlug: string): Promise<Sector | null> {
  const slug = sectorSlug(rawSlug);
  try {
    const dbSectors = await getDbSectors();
    const found = dbSectors.find((s) => s.slug === slug || String(s.id) === slug);
    if (found) return found;
  } catch (err) {
    console.warn("Aviso: Error buscando sector en MySQL:", err);
  }
  return DEFAULT_SECTORS.find((sector) => sector.slug === slug) ?? null;
}

/* ------------------------- Fases, fabricantes, PDF ------------------------ */
// Contenido fijo de la web: no se gestiona desde el panel.

export async function getFases(): Promise<Fase[]> {
  return DEFAULT_FASES;
}

export async function getFabricantes(): Promise<Fabricante[]> {
  return DEFAULT_FABRICANTES;
}

/** Descargables (PDF) que acompañan a las guías. */
export async function getDescargas(): Promise<Descarga[]> {
  return DEFAULT_DESCARGAS;
}

/* ------------------------------- Artículos -------------------------------- */

export async function getArticles(limit = 6): Promise<Article[]> {
  try {
    const dbArticles = await getDbArticles();
    if (dbArticles && dbArticles.length > 0) return dbArticles.slice(0, limit);
  } catch (err) {
    console.warn("Aviso: Error obteniendo artículos de MySQL:", err);
  }
  return DEFAULT_ARTICLES;
}

export async function getArticleBySlug(slug: string): Promise<Article | null> {
  try {
    const dbArticles = await getDbArticles();
    const found = dbArticles.find((a) => a.slug === slug || String(a.id) === slug);
    if (found) return found;
  } catch (err) {
    console.warn("Aviso: Error buscando artículo en MySQL:", err);
  }
  return DEFAULT_ARTICLES.find((article) => article.slug === slug) ?? null;
}

/* --------------------------------- Guías ---------------------------------- */

export async function getGuides(): Promise<Guide[]> {
  try {
    const dbGuides = await getDbGuides();
    if (dbGuides && dbGuides.length > 0) return dbGuides;
  } catch (err) {
    console.warn("Aviso: Error obteniendo guías de MySQL:", err);
  }
  return DEFAULT_GUIDES;
}

export async function getGuideBySlug(slug: string): Promise<Guide | null> {
  try {
    const dbGuides = await getDbGuides();
    const found = dbGuides.find((g) => g.slug === slug || String(g.id) === slug);
    if (found) return found;
  } catch (err) {
    console.warn("Aviso: Error buscando guía en MySQL:", err);
  }
  return DEFAULT_GUIDES.find((guide) => guide.slug === slug) ?? null;
}

/* -------------------------------- Ajustes --------------------------------- */

export async function getSettings(): Promise<SiteSettings> {
  try {
    const dbSettings = await getDbSettings();
    if (dbSettings && Object.keys(dbSettings).length > 0) return dbSettings;
  } catch (err) {
    console.warn("Aviso: Error obteniendo ajustes de MySQL:", err);
  }
  return DEFAULT_SETTINGS;
}

/* -------------------------- Portada Completa ------------------------------ */

export async function getHomeContent(): Promise<HomeContent> {
  try {
    const dbHome = await getDbHomeContent();
    if (dbHome && Object.keys(dbHome).length > 0) return dbHome;
  } catch (err) {
    console.warn("Aviso: Error obteniendo contenido de portada de MySQL:", err);
  }
  return DEFAULT_HOME_CONTENT;
}

export async function getHomeData(): Promise<HomeData> {
  const [heroSlides, showcaseSlides, projects, sectors, fases, fabricantes, articles, settings, homeContent, showcaseProject] =
    await Promise.all([
      getHeroSlides(),
      getShowcaseSlides(),
      getFeaturedHomeProjects(),
      getSectors(),
      getFases(),
      getFabricantes(),
      getArticles(),
      getSettings(),
      getHomeContent(),
      getShowcaseProject(),
    ]);

  return { heroSlides, showcaseSlides, projects, sectors, fases, fabricantes, articles, settings, homeContent, showcaseProject };
}
