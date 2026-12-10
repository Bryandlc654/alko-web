/**
 * Dirección V3: las cuatro divisiones comerciales de ALKO y las cinco etapas del
 * método (copy de Alko-recomendacion/BRIEF_EJECUCION_V3.md y su prototipo).
 *
 * ALKO trabaja en cuatro divisiones y nada más. Los servicios del panel no son divisiones:
 * son especialidades dentro de una de ellas (`sectorSlugs`), y así se muestran en el menú,
 * la portada y /servicios. Cada división enlaza a su bloque de /servicios (#id).
 */

export interface Division {
  id: "residential" | "corporate" | "hospitality" | "industrial";
  num: string;
  name: string;
  /** Nombre en castellano (para formularios y textos accesibles). */
  label: string;
  desc: string;
  /** Imagen provisional: sustituir por obra real de ALKO con permiso fotográfico. */
  image: string;
  /** Especialidades (slugs de los servicios del panel) de esta división, en el orden en que se muestran. */
  sectorSlugs: string[];
}

export const DIVISIONS: Division[] = [
  {
    id: "residential",
    num: "01",
    name: "Residential",
    label: "Residencial",
    desc: "Viviendas, reformas integrales y proyectos residenciales de alta gama.",
    image: "/division-residencial.jpg",
    sectorSlugs: ["residencial", "viviendas-unifamiliares", "concierge-familias-extranjeras"],
  },
  {
    id: "corporate",
    num: "02",
    name: "Corporate",
    label: "Corporativo",
    desc: "Oficinas, sedes empresariales e implantación de empresas.",
    image: "/division-corporate.jpg",
    sectorSlugs: ["oficinas", "implantacion-de-empresas", "cabinas-acusticas-oficinas"],
  },
  {
    id: "hospitality",
    num: "03",
    name: "Hospitality & Retail",
    label: "Hospitalidad y comercio",
    desc: "Hoteles, restauración, boutiques, locales comerciales y showrooms.",
    image: "/division-hospitality.jpg",
    sectorSlugs: ["hospitality", "retail", "restauracion-de-locales"],
  },
  {
    id: "industrial",
    num: "04",
    name: "Industrial & Technical",
    label: "Industrial y técnico",
    desc: "Adecuación de naves, rehabilitación e instalaciones complejas.",
    image: "/division-industrial.jpg",
    sectorSlugs: ["naves-industriales", "carpinteria-metalica", "ventanas-acusticas"],
  },
];

/** Método ALKO: cinco etapas, sin compromisos universales no contratados. */
export const METHOD_STEPS: { num: string; title: string; text: string; image: string }[] = [
  {
    num: "01",
    title: "Escuchar y evaluar",
    image: "/metodo-escuchar.jpg",
    text: "Revisamos necesidades, documentación existente y características del inmueble para delimitar el encargo.",
  },
  {
    num: "02",
    title: "Definir el alcance",
    image: "/metodo-definir-alcance.jpg",
    text: "Establecemos las soluciones y partidas a estudiar, los criterios técnicos y las responsabilidades de cada interviniente.",
  },
  {
    num: "03",
    title: "Planificar y comprar",
    image: "/metodo-planificar.jpg",
    text: "Organizamos los oficios, el calendario de ejecución y la selección de materiales de acuerdo con el proyecto aprobado.",
  },
  {
    num: "04",
    title: "Ejecutar y coordinar",
    image: "/metodo-ejecutar.jpg",
    text: "Trabajamos con control de calidad, seguimiento del avance y comunicación de incidencias durante la obra.",
  },
  {
    num: "05",
    title: "Verificar y entregar",
    image: "/metodo-entregar.jpg",
    text: "Comprobamos los trabajos y formalizamos la entrega conforme al alcance contratado.",
  },
];

/** Opciones del campo «División» de los formularios (las cuatro divisiones + «Otro»). */
export const DIVISION_OPTIONS: string[] = [...DIVISIONS.map((division) => division.name), "Otro"];

/** División a la que pertenece un servicio actual, para preseleccionarla en su CTA. */
export function divisionForSector(sectorSlug?: string): string | undefined {
  if (!sectorSlug) return undefined;
  return DIVISIONS.find((division) => division.sectorSlugs.includes(sectorSlug))?.name;
}

/**
 * Reparte los servicios del panel en las cuatro divisiones, en el orden de `sectorSlugs`.
 * Un servicio nuevo que aún no figure en ninguna división va a `others` (no se pierde,
 * pero tampoco aparece como una división más): añádelo a la división que le toque.
 */
export function groupByDivision<T extends { slug: string }>(sectors: T[]): {
  groups: { division: Division; sectors: T[] }[];
  others: T[];
} {
  const bySlug = new Map(sectors.map((sector) => [sector.slug, sector]));
  const used = new Set<string>();
  const groups = DIVISIONS.map((division) => ({
    division,
    sectors: division.sectorSlugs.flatMap((slug) => {
      const sector = bySlug.get(slug);
      if (!sector) return [];
      used.add(slug);
      return [sector];
    }),
  }));
  return { groups, others: sectors.filter((sector) => !used.has(sector.slug)) };
}
