// Admin panel configuration. `fields` drive both the form in the admin UI and
// the server-side allow-list (lib/admin-sanitize.ts).
import { SECTIONS } from './site-settings';

export type FieldType =
  | 'text' | 'textarea' | 'number' | 'checkbox' | 'url' | 'email' | 'slug'
  | 'list' | 'select' | 'image' | 'file' | 'rows';

export interface AdminColumn {
  key: string;
  label: string;
  type?: 'text' | 'number';
}

export interface AdminField {
  key: string;
  label: string;
  type: FieldType;
  help?: string;
  required?: boolean;
  group?: string;
  options?: { value: string; label: string }[];
  columns?: AdminColumn[];
}

export interface AdminCollection {
  key: string;
  label: string;
  singular: string;
  fields: AdminField[];
  /** First entry is the row title, the rest is the small text under it. */
  listColumns: string[];
  /** One document only: opens straight into the form. */
  singleton?: boolean;
  /** Not an editable section (has its own page). */
  hidden?: boolean;
  help?: string;
}

const published: AdminField = { key: 'published', label: 'Show on the website', type: 'checkbox' };

const sectionFields: AdminField[] = SECTIONS.flatMap((s) => [
  { key: `${s.id}_show`, label: `Show ${s.label}`, type: 'checkbox' as const, group: 'Section headings' },
  { key: `${s.id}_tag`, label: `${s.label}: small tag`, type: 'text' as const, group: 'Section headings' },
  { key: `${s.id}_title`, label: `${s.label}: title`, type: 'text' as const, group: 'Section headings' },
  { key: `${s.id}_subtitle`, label: `${s.label}: subtitle`, type: 'textarea' as const, group: 'Section headings' },
]);

const inGroup = (group: string, fields: AdminField[]): AdminField[] => fields.map((f) => ({ ...f, group }));

export const ADMIN_COLLECTIONS: AdminCollection[] = [
  {
    key: 'site',
    label: 'Site settings',
    singular: 'Site settings',
    singleton: true,
    listColumns: [],
    help: 'Headings, hero terminal, quick facts, services page text, footer and SEO.',
    fields: [
      ...inGroup('Hero', [
        { key: 'hireLabel', label: 'Button: services', type: 'text', help: 'Leave a button empty to hide it.' },
        { key: 'projectsLabel', label: 'Button: projects', type: 'text' },
        { key: 'contactLabel', label: 'Button: contact', type: 'text' },
        { key: 'resumeLabel', label: 'Button: resume', type: 'text' },
        { key: 'terminalShow', label: 'Show the terminal', type: 'checkbox' },
        { key: 'terminalTitle', label: 'Terminal title', type: 'text' },
        { key: 'terminalCommand', label: 'Terminal command', type: 'text' },
        { key: 'terminalRows', label: 'Terminal lines', type: 'rows', columns: [{ key: 'key', label: 'Name' }, { key: 'value', label: 'Value' }] },
      ]),
      ...inGroup('About', [
        { key: 'degreeHighlight', label: 'Degree highlight', type: 'text' },
        { key: 'quickFacts', label: 'Quick facts', type: 'rows', columns: [{ key: 'label', label: 'Label' }, { key: 'value', label: 'Value' }] },
      ]),
      ...sectionFields,
      ...inGroup('Projects', [
        { key: 'openProjectsTitle', label: 'Open source: title', type: 'text' },
        { key: 'openProjectsText', label: 'Open source: text', type: 'textarea' },
        { key: 'privateProjectsTitle', label: 'Private systems: title', type: 'text' },
        { key: 'privateProjectsText', label: 'Private systems: text', type: 'textarea' },
        { key: 'projectsNotice', label: 'Notice under the projects', type: 'textarea' },
      ]),
      ...inGroup('Articles', [
        { key: 'articlesSource', label: 'Where articles come from', type: 'select', options: [{ value: 'devto', label: 'dev.to (automatic)' }, { value: 'database', label: 'The Articles list in this panel' }] },
        { key: 'devtoUsername', label: 'dev.to username', type: 'text' },
        { key: 'articlesCount', label: 'How many to show at first', type: 'number' },
        { key: 'articlesMax', label: 'How many in total', type: 'number', help: 'Each "Load more" click adds 4. After the last one, the dev.to link appears.' },
      ]),
      ...inGroup('Education and contact', [
        { key: 'languages', label: 'Languages', type: 'list', help: 'One per line.' },
        { key: 'interests', label: 'Areas of interest', type: 'list', help: 'One per line.' },
        { key: 'contactLocation', label: 'Contact location line', type: 'text' },
        { key: 'contactFormShow', label: 'Show the contact form', type: 'checkbox' },
      ]),
      ...inGroup('Services page', [
        { key: 'servicesTag', label: 'Small tag', type: 'text' },
        { key: 'servicesTitle', label: 'Title', type: 'text' },
        { key: 'servicesIntro', label: 'Intro', type: 'textarea' },
        { key: 'servicesTrust', label: 'Trust line', type: 'textarea', help: 'The lowest price is added after this automatically.' },
        { key: 'servicesSteps', label: 'How it works', type: 'rows', columns: [{ key: 'title', label: 'Step' }, { key: 'text', label: 'Text' }] },
        { key: 'faqTitle', label: 'FAQ title', type: 'text' },
        { key: 'faqSubtitle', label: 'FAQ subtitle', type: 'textarea' },
        { key: 'orderTitle', label: 'Custom order title', type: 'text' },
        { key: 'orderText', label: 'Custom order text', type: 'textarea' },
      ]),
      ...inGroup('Logo and footer', [
        { key: 'brandUser', label: 'Logo part 1', type: 'text' },
        { key: 'brandHost', label: 'Logo part 2', type: 'text' },
        { key: 'brandPath', label: 'Logo part 3', type: 'text' },
        { key: 'footerText', label: 'Footer text', type: 'text', help: 'Empty = your name and role.' },
        { key: 'showAdminLink', label: 'Show the Admin link in the footer', type: 'checkbox' },
      ]),
      ...inGroup('Search engines', [
        { key: 'seoTitle', label: 'Home: title', type: 'text' },
        { key: 'seoDescription', label: 'Home: description', type: 'textarea' },
        { key: 'seoServicesTitle', label: 'Services: title', type: 'text' },
        { key: 'seoServicesDescription', label: 'Services: description', type: 'textarea' },
        { key: 'seoImage', label: 'Share image (1200 x 630)', type: 'image' },
        { key: 'googleVerification', label: 'Google verification code', type: 'text' },
        { key: 'employer', label: 'Current employer', type: 'text' },
        { key: 'school', label: 'University', type: 'text' },
      ]),
    ],
  },
  {
    key: 'profile',
    label: 'Profile',
    singular: 'Profile',
    singleton: true,
    listColumns: [],
    help: 'Your name, photo, resume, bio and links.',
    fields: [
      ...inGroup('Basics', [
        { key: 'name', label: 'Name', type: 'text', required: true },
        { key: 'role', label: 'Role / title', type: 'text', required: true },
        { key: 'heroRoles', label: 'Typing roles in the hero', type: 'list', help: 'One per line.' },
        { key: 'tagline', label: 'Hero tagline', type: 'textarea' },
        { key: 'bio', label: 'Bio, paragraph 1', type: 'textarea' },
        { key: 'bio2', label: 'Bio, paragraph 2', type: 'textarea' },
        { key: 'location', label: 'Location', type: 'text' },
      ]),
      ...inGroup('Photo and resume', [
        { key: 'imageUrl', label: 'Photo', type: 'image' },
        { key: 'resumeUrl', label: 'Resume (PDF)', type: 'file' },
      ]),
      ...inGroup('Contact and links', [
        { key: 'email', label: 'Email', type: 'email', required: true },
        { key: 'phone', label: 'Phone', type: 'text' },
        { key: 'whatsapp', label: 'WhatsApp link', type: 'url', help: 'Example: https://wa.me/8801XXXXXXXXX' },
        { key: 'github', label: 'GitHub link', type: 'url' },
        { key: 'linkedin', label: 'LinkedIn link', type: 'url' },
        { key: 'devto', label: 'dev.to link', type: 'url' },
        { key: 'fiverr', label: 'Fiverr link', type: 'url' },
      ]),
    ],
  },
  {
    key: 'skills',
    label: 'Skills',
    singular: 'skill group',
    listColumns: ['title', 'items'],
    fields: [
      { key: 'title', label: 'Group title', type: 'text', required: true, help: 'The group named "Programming & Web" shows as the wide row at the bottom.' },
      { key: 'command', label: 'Terminal command', type: 'text', help: 'Example: ls /skills/cloud' },
      { key: 'items', label: 'Skills', type: 'list', help: 'One per line.' },
      published,
    ],
  },
  {
    key: 'experience',
    label: 'Experience',
    singular: 'job',
    listColumns: ['role', 'company', 'period'],
    fields: [
      { key: 'role', label: 'Role', type: 'text', required: true },
      { key: 'company', label: 'Company', type: 'text', required: true },
      { key: 'period', label: 'Period', type: 'text', help: 'Example: May 2025 – Present' },
      { key: 'points', label: 'Bullet points', type: 'list', help: 'One per line.' },
      published,
    ],
  },
  {
    key: 'projects',
    label: 'Projects',
    singular: 'project',
    listColumns: ['title', 'category'],
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'slug', label: 'Short id', type: 'slug', help: 'Empty = made from the title.' },
      { key: 'category', label: 'Group', type: 'select', options: [{ value: 'Open Source & Automation', label: 'Open source' }, { value: 'Production & Private Systems', label: 'Private system' }] },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'tech', label: 'Tech', type: 'list', help: 'One per line.' },
      { key: 'githubUrl', label: 'GitHub link', type: 'url', help: 'Empty for private systems.' },
      { key: 'badge', label: 'Private badge', type: 'text', help: 'Only for private systems. Example: Private Infrastructure' },
      { key: 'langDot', label: 'Color dot', type: 'select', options: [{ value: '', label: 'None' }, { value: 'python', label: 'Python' }, { value: 'shell', label: 'Shell' }, { value: 'js', label: 'JavaScript' }, { value: 'infra', label: 'Infrastructure' }] },
      published,
    ],
  },
  {
    key: 'services',
    label: 'Services',
    singular: 'service',
    listColumns: ['title', 'tiers'],
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'slug', label: 'Page address', type: 'slug', help: '/services/your-text. Empty = made from the title.' },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'tech', label: 'Tags', type: 'list', help: 'One per line.' },
      { key: 'tiers', label: 'Packages and prices', type: 'rows', columns: [{ key: 'name', label: 'Package' }, { key: 'price', label: 'Price ($)', type: 'number' }, { key: 'deliveryDays', label: 'Days', type: 'number' }, { key: 'label', label: 'What is included' }] },
      { key: 'imageUrl', label: 'Image', type: 'image', help: 'Empty = terminal banner.' },
      { key: 'bannerCommand', label: 'Terminal banner text', type: 'text', help: 'Used when there is no image. Example: ufw enable' },
      { key: 'fiverrUrl', label: 'Fiverr link', type: 'url' },
      published,
    ],
  },
  {
    key: 'faqs',
    label: 'FAQ',
    singular: 'question',
    listColumns: ['question', 'answer'],
    fields: [
      { key: 'question', label: 'Question', type: 'text', required: true },
      { key: 'answer', label: 'Answer', type: 'textarea', required: true },
      published,
    ],
  },
  {
    key: 'articles',
    label: 'Articles',
    singular: 'article',
    listColumns: ['title', 'publishedAt'],
    help: 'Used only when Site settings > Articles is set to "The Articles list in this panel", or when dev.to does not answer.',
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'url', label: 'Link', type: 'url', required: true },
      { key: 'coverImage', label: 'Cover image', type: 'image' },
      { key: 'publishedAt', label: 'Date', type: 'text', help: 'Example: 2026-12-03' },
      { key: 'readingTimeMinutes', label: 'Minutes to read', type: 'number' },
      { key: 'description', label: 'Description', type: 'textarea' },
      { key: 'tags', label: 'Tags', type: 'list', help: 'One per line.' },
      published,
    ],
  },
  {
    key: 'certifications',
    label: 'Certifications',
    singular: 'certification',
    listColumns: ['title', 'issuer', 'year'],
    fields: [
      { key: 'title', label: 'Title', type: 'text', required: true },
      { key: 'issuer', label: 'Issuer', type: 'text' },
      { key: 'year', label: 'Year', type: 'text' },
      published,
    ],
  },
  {
    key: 'education',
    label: 'Education',
    singular: 'education entry',
    listColumns: ['degree', 'school', 'detail'],
    fields: [
      { key: 'degree', label: 'Degree', type: 'text', required: true },
      { key: 'school', label: 'School', type: 'text' },
      { key: 'period', label: 'Period', type: 'text', help: 'Shown only when Detail is empty.' },
      { key: 'detail', label: 'Detail', type: 'text', help: 'Example: Completed May 2026' },
      published,
    ],
  },
  {
    key: 'messages',
    label: 'Messages',
    singular: 'message',
    listColumns: ['name', 'email', 'subject'],
    hidden: true,
    fields: [{ key: 'read', label: 'Read', type: 'checkbox' }],
  },
];

export const EDITABLE = ADMIN_COLLECTIONS.filter((c) => !c.hidden);
export const LISTS = EDITABLE.filter((c) => !c.singleton);

export function getCollection(key: string): AdminCollection | undefined {
  return ADMIN_COLLECTIONS.find((c) => c.key === key);
}
