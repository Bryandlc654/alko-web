import type { Locale } from "@/lib/i18n";

/**
 * Textos de la página del equipo (/equipo y /en/team).
 *
 * En castellano mandan los textos del panel (estos son los de respaldo). En inglés no hay panel:
 * se usan estos, los nombres de las personas salen del panel y su función se traduce con `roles`
 * (una función que no esté en la lista se muestra tal cual).
 *
 * Mientras el panel no tenga personas cargadas, la página presenta el equipo por `departments`
 * (sin nombres personales).
 */
const es = {
  meta: {
    title: "Equipo de ALKO, construcción y reformas en Madrid",
    description:
      "El equipo de ALKO: dirección técnica, arquitectura, jefatura de obra, instalaciones y atención al cliente, con un mismo criterio en cada obra de Madrid.",
  },
  breadcrumbParent: "Nosotros",
  breadcrumb: "Equipo",
  header: {
    eyebrow: "Equipo",
    title: "Personas detrás de cada obra",
    description:
      "Un equipo multidisciplinar que comparte un mismo criterio constructivo. Dirección técnica, arquitectura, obra, instalaciones y atención al cliente.",
    alt: "Jefe de obra de ALKO revisando planos con el equipo en obra",
    caption: "El equipo, en obra",
  },
  stats: { people: "Profesionales", departments: "Departamentos", lead: "Dirección de obra" },
  philosophy: {
    label: "Cómo trabajamos",
    title: "Menos compartimentos. Más equipo.",
    text: "Trabajamos como un solo equipo, no como departamentos aislados. Eso reduce interfaces, acelera decisiones y mantiene la coherencia del proyecto de principio a fin.",
    link: "Conoce el método ALKO",
  },
  grid: {
    tag: "Nuestro equipo",
    title: "Nuestros profesionales",
    intro: "Perfiles que comparten un mismo criterio constructivo y una sola dirección de obra.",
  },
  departments: {
    title: "Un equipo, seis áreas",
    intro: "Cada área aporta su especialidad bajo una sola dirección de obra, con un mismo criterio constructivo de principio a fin.",
    items: [
      { title: "Dirección técnica", text: "Planificación, control de costes y plazos, y una única responsabilidad sobre el proyecto." },
      { title: "Arquitectura", text: "Proyecto, distribución y definición de soluciones constructivas y acabados." },
      { title: "Jefatura de obra", text: "Coordinación diaria de los oficios en obra, calidad de ejecución y seguridad." },
      { title: "Instalaciones", text: "Electricidad, fontanería, climatización y sistemas técnicos, integrados desde el proyecto." },
      { title: "Compras y materiales", text: "Selección de proveedores, pedidos y logística de materiales para cumplir plazos y calidades." },
      { title: "Atención al cliente", text: "Un interlocutor que informa del avance y resuelve cada consulta hasta la entrega." },
    ],
  },
  cta: {
    label: "Siguiente paso",
    title: "¿Sumamos tu proyecto al equipo?",
    description: "Cuéntanos qué necesitas y te ponemos en contacto con la persona adecuada.",
    button: "Solicitar consultoría",
    careers: "Trabaja con nosotros",
  },
  roles: {} as Record<string, string>,
};

export type TeamCopy = typeof es;

const en: TeamCopy = {
  meta: {
    title: "ALKO team, construction and renovation in Madrid",
    description:
      "Meet the ALKO team: technical management, architecture, site management, building services and client care, with one standard on every project in Madrid.",
  },
  breadcrumbParent: "About",
  breadcrumb: "Team",
  header: {
    eyebrow: "Team",
    title: "The people behind every project",
    description:
      "A multidisciplinary team that shares one construction standard. Technical management, architecture, site work, building services and client care.",
    alt: "ALKO site manager reviewing drawings with the team on site",
    caption: "The team, on site",
  },
  stats: { people: "Professionals", departments: "Departments", lead: "Site management" },
  philosophy: {
    label: "How we work",
    title: "Fewer silos. More team.",
    text: "We work as one team, not as separate departments. That cuts hand-offs, speeds up decisions and keeps the project consistent from start to finish.",
    link: "Discover the ALKO method",
  },
  grid: {
    tag: "Our team",
    title: "Our professionals",
    intro: "People who share one construction standard and a single site management team.",
  },
  departments: {
    title: "One team, six areas",
    intro: "Each area brings its own expertise under a single site management team, with one construction standard from start to finish.",
    items: [
      { title: "Technical management", text: "Planning, cost and schedule control, and single-point responsibility for the project." },
      { title: "Architecture", text: "Design, layout and the definition of construction details and finishes." },
      { title: "Site management", text: "Day-to-day coordination of trades on site, build quality and safety." },
      { title: "Building services", text: "Electrical, plumbing, HVAC and technical systems, integrated from the design stage." },
      { title: "Procurement and materials", text: "Supplier selection, ordering and materials logistics to meet deadlines and specifications." },
      { title: "Client care", text: "One point of contact who reports on progress and answers every question through to handover." },
    ],
  },
  cta: {
    label: "Next step",
    title: "Shall we add your project to the team?",
    description: "Tell us what you need and we’ll put you in touch with the right person.",
    button: "Request a consultation",
    careers: "Careers",
  },
  roles: {
    "Dirección técnica": "Technical management",
    Arquitectura: "Architecture",
    "Arquitectura técnica": "Building engineering",
    "Jefatura de obra": "Site management",
    "Jefe de obra": "Site manager",
    Instalaciones: "Building services",
    "Compras y materiales": "Procurement and materials",
    Compras: "Procurement",
    "Atención al cliente": "Client care",
    Administración: "Administration",
    Gerencia: "Management",
    Interiorismo: "Interior design",
    Encargado: "Site foreman",
  },
};

export const TEAM_COPY: Record<Locale, TeamCopy> = { es, en };
