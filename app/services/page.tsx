import type { Metadata } from 'next';
import Link from 'next/link';
import { getContent } from '../../lib/content';
import { SITE_URL } from '../../lib/seed-data';
import type { ServiceItem } from '../../lib/types';

export const revalidate = 60;

const OG_IMAGE = 'https://shuvo-halder.github.io/assets/images/og-image.png';

function lowestPrice(services: ServiceItem[]): number {
  return Math.min(...services.flatMap((s) => s.tiers.map((t) => t.price)));
}

export async function generateMetadata(): Promise<Metadata> {
  const content = await getContent();
  const from = lowestPrice(content.services.filter((s) => s.published));
  const title = `DevOps & Cloud Services | Shuvo Halder - Hire from $${from}`;
  const description = `Fixed-price DevOps & cloud services from $${from}: Linux server hardening, Docker & Kubernetes, Proxmox/OpenStack private cloud, NGINX & SSL, CI/CD, monitoring, networking & business email servers.`;
  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}/services` },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/services`,
      type: 'website',
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: 'Shuvo Halder Portfolio' }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [OG_IMAGE] },
  };
}

// Services without a Fiverr image get a small terminal "screenshot" instead,
// so every card in the grid has the same shape.
const ART_COMMAND: Record<string, string> = {
  'linux-server-setup-hardening': 'ufw enable',
  'proxmox-vmware-openstack-cloud': 'pvecm status',
  'nginx-ssl-certbot-migration': 'certbot --nginx',
  'cicd-pipeline-github-actions': 'git push origin main',
  'monitoring-prometheus-grafana': 'systemctl start prometheus',
  'network-mikrotik-bgp-ospf-vlan': '/routing bgp print',
};

function ServiceCard({
  service,
  profile,
}: {
  service: ServiceItem;
  profile: { email: string; whatsapp: string };
}) {
  return (
    <article className="project-card service-card">
      {service.imageUrl ? (
        // Plain <img>, exactly like the static site's services.html.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="project-image service-image"
          src={service.imageUrl}
          alt={`${service.title} service by Shuvo Halder`}
          width={1054}
          height={629}
          loading="lazy"
        />
      ) : (
        <div className="service-art" aria-hidden="true">
          <span>
            <b>$</b> {ART_COMMAND[service.slug] || 'ls /services'}
          </span>
        </div>
      )}
      <h2 className="project-title">
        <Link href={`/services/${service.slug}`} style={{ color: 'inherit' }}>
          {service.title}
        </Link>
      </h2>
      <p className="project-description">{service.description}</p>
      <ul className="project-tech-list">
        {service.tech.map((t) => (
          <li key={t} className="project-tech-item">
            {t}
          </li>
        ))}
      </ul>
      <dl className="price-tiers">
        {service.tiers.map((tier) => (
          <div key={tier.name}>
            <dt>{tier.name}</dt>
            <dd className="price">${tier.price}</dd>
            <dd>
              {tier.deliveryDays} day{tier.deliveryDays > 1 ? 's' : ''}
            </dd>
          </div>
        ))}
      </dl>
      <a
        href={`mailto:${profile.email}?subject=${encodeURIComponent(`Service inquiry: ${service.title}`)}`}
        className="btn btn-primary service-order"
      >
        Order by email
      </a>
      <div className="service-alt">
        <Link href={`/services/${service.slug}`} className="project-link-cta">
          Details <span aria-hidden="true">&rarr;</span>
        </Link>
        <a href={profile.whatsapp} target="_blank" rel="noopener noreferrer" className="project-link-cta">
          WhatsApp <span aria-hidden="true">&rarr;</span>
        </a>
        {service.fiverrUrl && (
          <a href={service.fiverrUrl} target="_blank" rel="noopener noreferrer" className="project-link-cta">
            Fiverr <span aria-hidden="true">&rarr;</span>
          </a>
        )}
      </div>
    </article>
  );
}

export default async function ServicesPage() {
  const content = await getContent();
  const p = content.profile;
  const services = content.services.filter((s) => s.published);
  const faqs = content.faqs.filter((f) => f.published);
  const minPrice = lowestPrice(services);

  const serviceLd = {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: 'DevOps & Cloud Infrastructure Services',
    serviceType: 'DevOps and Cloud Infrastructure',
    provider: { '@type': 'Person', name: p.name, url: SITE_URL },
    areaServed: 'Worldwide',
    url: `${SITE_URL}/services`,
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Infrastructure Services',
      itemListElement: services.map((s) => ({
        '@type': 'Offer',
        itemOffered: { '@type': 'Service', name: s.title },
        price: Math.min(...s.tiers.map((t) => t.price)),
        priceCurrency: 'USD',
        url: `${SITE_URL}/services/${s.slug}`,
      })),
    },
  };
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.question,
      acceptedAnswer: { '@type': 'Answer', text: f.answer },
    })),
  };
  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Services', item: `${SITE_URL}/services` },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(serviceLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />

      <section id="services" className="section" aria-labelledby="services-heading">
        <div className="container">
          <header className="section-header reveal-item">
            <span className="section-tag">// services</span>
            <h1 id="services-heading" className="section-title">
              Services
            </h1>
            <p className="section-subtitle">
              DevOps and cloud infrastructure services for startups and small businesses: pick a
              service, pick a package, and get production-grade infrastructure work - fixed scope,
              fixed price, no surprises.
            </p>
            <p className="section-subtitle">
              Every gig is delivered by a{' '}
              <Link href="/#about">RHCSA and CCNA certified engineer</Link> with 3+ years of
              hands-on production experience - see <Link href="/#projects">past projects</Link>{' '}
              and <Link href="/#experience">work experience</Link> before you order. Prices start
              from ${minPrice}.
            </p>
          </header>

          <ol className="steps" aria-label="How it works">
            <li>
              <strong>Choose a gig</strong> and a package from the list.
            </li>
            <li>
              <strong>Send your requirements</strong> by email or WhatsApp.
            </li>
            <li>
              <strong>Get a confirmed price and date</strong> before any work starts.
            </li>
          </ol>

          <div className="services-grid">
            {services.map((service) => (
              <ServiceCard key={service.slug} service={service} profile={p} />
            ))}
          </div>
        </div>
      </section>

      <section id="faq" className="section" aria-labelledby="faq-heading">
        <div className="container">
          <header className="section-header reveal-item">
            <span className="section-tag">// faq</span>
            <h2 id="faq-heading" className="section-title">
              Frequently Asked Questions
            </h2>
            <p className="section-subtitle">
              Answers before you order - anything else, just ask on Email or WhatsApp.
            </p>
          </header>
          <div className="faq-list">
            {faqs.map((faq) => (
              <details key={faq.question} className="faq-item">
                <summary>{faq.question}</summary>
                <p>{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section id="order" className="section" aria-labelledby="order-heading">
        <div className="container">
          <div className="contact-wrapper reveal-item">
            <div className="contact-prompt">// custom project?</div>
            <h2 id="order-heading" className="contact-heading">
              Need Something Custom?
            </h2>
            <p className="contact-text">
              Not on the list? Tell me what your infrastructure needs - a full private cloud, a
              migration, or ongoing server management - and I will scope it for you.
            </p>
            <div className="contact-actions">
              <a
                href={`mailto:${p.email}?subject=Custom%20project%20inquiry`}
                className="btn btn-primary btn-mail-command"
                aria-label={`Send email to ${p.email}`}
              >
                <span className="term-prompt-sym">$</span>
                <span className="cmd-name">mail</span>
                <span className="cmd-arg">{p.email}</span>
              </a>
              <a
                href={p.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                aria-label="WhatsApp Shuvo Halder"
              >
                WhatsApp +880 1710-634144
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
