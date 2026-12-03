// Site-wide text and switches that are not a list of items: section headings,
// hero terminal, quick facts, services page copy, SEO. Edited at /admin/site.
// A key missing from the database falls back to the default below.
export interface Row {
  [key: string]: string;
}

export const SECTIONS = [
  { id: 'about', label: 'About', tag: '// 01. background', title: 'About Me', subtitle: '' },
  { id: 'skills', label: 'Skills', tag: '// 02. capabilities', title: 'Technical Skills', subtitle: 'Core competencies across cloud architecture, systems engineering, automation, and enterprise networking.' },
  { id: 'experience', label: 'Experience', tag: '// 03. journey', title: 'Work Experience', subtitle: 'Hands-on engineering roles across infrastructure, private cloud deployment, and system engineering.' },
  { id: 'projects', label: 'Projects', tag: '// 04. work', title: 'Featured Projects', subtitle: 'Real-world systems, cloud infrastructure deployments, and automation tooling.' },
  { id: 'articles', label: 'Articles', tag: '// 05. writing', title: 'Latest Articles', subtitle: 'Technical write-ups, cloud architecture breakdowns, and automation guides published on dev.to.' },
  { id: 'certifications', label: 'Certifications', tag: '// 06. credentials', title: 'Certifications', subtitle: 'Formal professional certifications and technical specializations.' },
  { id: 'education', label: 'Education', tag: '// 07. academics', title: 'Education', subtitle: 'Academic foundations in Computer Science and Engineering.' },
  { id: 'contact', label: 'Contact', tag: "// 08. let's connect", title: 'Get In Touch', subtitle: 'Whether you are exploring private cloud deployments, OpenStack virtualization, Kubernetes orchestration, or system engineering collaborations, feel free to reach out.' },
] as const;

export type SectionId = (typeof SECTIONS)[number]['id'];

const sectionDefaults: Record<string, string | boolean> = {};
for (const s of SECTIONS) {
  sectionDefaults[`${s.id}_show`] = true;
  sectionDefaults[`${s.id}_tag`] = s.tag;
  sectionDefaults[`${s.id}_title`] = s.title;
  sectionDefaults[`${s.id}_subtitle`] = s.subtitle;
}

const base = {
  // Logo and footer
  brandUser: 'shuvo',
  brandHost: '@infra',
  brandPath: ':~$',
  footerText: '',
  showAdminLink: true,

  // Hero
  hireLabel: 'Hire Me',
  projectsLabel: 'View Projects',
  contactLabel: 'Contact Me',
  resumeLabel: 'Download Resume',
  terminalShow: true,
  terminalTitle: 'shuvo@infra: ~',
  terminalCommand: './infra-summary',
  terminalRows: [
    { key: 'OpenStack', value: '3-node cluster' },
    { key: 'Proxmox VE', value: '3-node cluster' },
    { key: 'Ceph', value: '50 TB storage' },
    { key: 'Workloads', value: '150+ VMs' },
    { key: 'Uptime', value: '99.2%' },
  ] as Row[],

  // About
  degreeHighlight: 'B.Sc in CSE, Dhaka International University (completed May 2026)',
  quickFacts: [
    { label: 'Experience', value: 'In IT since 2022' },
    { label: 'Virtualization', value: 'OpenStack • Proxmox • ESXi' },
    { label: 'Storage & Orchestration', value: '50 TB Ceph + k3s' },
    { label: 'Scale & Uptime', value: '150+ VMs, 99.2% uptime' },
    { label: 'Certifications', value: 'RHCSA • CCNA' },
    { label: 'Location', value: 'Based in Dhaka, Bangladesh · Open to remote work worldwide' },
  ] as Row[],

  // Projects
  openProjectsTitle: 'Open Source & Automation',
  openProjectsText: 'Public automation tooling, VPS management platforms, and operational scripts.',
  privateProjectsTitle: 'Production & Private Systems',
  privateProjectsText: 'Enterprise infrastructure, campus networks, and business platforms built in production environments.',
  projectsNotice: 'Some projects are not public due to confidentiality. Demos available on request.',

  // Articles
  articlesSource: 'devto',
  devtoUsername: 'shuvo_h',
  articlesCount: 4,
  articlesMax: 12,

  // Education and contact
  languages: ['Bengali (Native)', 'English (Professional Working Proficiency)'],
  interests: ['Cybersecurity Research', 'Open Source Contribution', 'Private Cloud Architecture'],
  contactLocation: 'Based in Dhaka, Bangladesh · Open to remote work worldwide',
  contactFormShow: true,

  // Services page
  servicesTag: '// services',
  servicesTitle: 'Services',
  servicesIntro: 'DevOps and cloud infrastructure services for startups and small businesses: pick a service, pick a package, and get production-grade infrastructure work - fixed scope, fixed price, no surprises.',
  servicesTrust: 'Every gig is delivered by a RHCSA and CCNA certified engineer with 3+ years of hands-on production experience.',
  servicesSteps: [
    { title: 'Choose a gig', text: 'and a package from the list.' },
    { title: 'Send your requirements', text: 'by email or WhatsApp.' },
    { title: 'Get a confirmed price and date', text: 'before any work starts.' },
  ] as Row[],
  faqTitle: 'Frequently Asked Questions',
  faqSubtitle: 'Answers before you order - anything else, just ask on Email or WhatsApp.',
  orderTitle: 'Need Something Custom?',
  orderText: 'Not on the list? Tell me what your infrastructure needs - a full private cloud, a migration, or ongoing server management - and I will scope it for you.',

  // Search engines
  seoTitle: 'Shuvo Halder | System & Cloud Infrastructure Engineer',
  seoDescription: 'System & Cloud Infrastructure Engineer in Dhaka, Bangladesh specializing in OpenStack, Proxmox, VMware ESXi, Ceph storage, Kubernetes, Linux, and networking.',
  seoImage: 'https://shuvo-halder.github.io/assets/images/og-image.png',
  seoServicesTitle: 'DevOps & Cloud Services | Shuvo Halder',
  seoServicesDescription: 'Fixed-price DevOps & cloud services: Linux server hardening, Docker & Kubernetes, Proxmox/OpenStack private cloud, NGINX & SSL, CI/CD, monitoring, networking & business email servers.',
  googleVerification: 'K8mo0_NpGWgWPjdvIsjIHftorGojaTw3g4eWcybtNnE',
  employer: 'Plexus Cloud',
  school: 'Dhaka International University',
};

export type SiteSettings = typeof base & Record<string, unknown>;

export const SITE_DEFAULTS = { ...sectionDefaults, ...base } as SiteSettings;

export function mergeSettings(saved: Record<string, unknown> | null | undefined): SiteSettings {
  const out: Record<string, unknown> = { ...SITE_DEFAULTS };
  for (const [key, value] of Object.entries(saved || {})) {
    if (key in SITE_DEFAULTS && value !== null && value !== undefined) out[key] = value;
  }
  return out as SiteSettings;
}

export function section(site: SiteSettings, id: SectionId) {
  return {
    show: site[`${id}_show`] !== false,
    tag: String(site[`${id}_tag`] ?? ''),
    title: String(site[`${id}_title`] ?? ''),
    subtitle: String(site[`${id}_subtitle`] ?? ''),
  };
}
