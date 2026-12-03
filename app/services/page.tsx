import type { Metadata } from 'next';
import Link from 'next/link';
import { getContent } from '../../lib/content';
import { seedContent, SITE_URL } from '../../lib/seed-data';
import type { ServiceItem } from '../../lib/types';

export const revalidate = 60;

function lowestPrice(services: ServiceItem[]): number | null {
  const prices = services.flatMap((s) => s.tiers.map((t) => t.price));
  return prices.length ? Math.min(...prices) : null;
}

export async function generateMetadata(): Promise<Metadata> {
  const { site, services } = await getContent();
  const from = lowestPrice(services.filter((s) => s.published !== false));
  const title = from === null ? site.seoServicesTitle : `${site.seoServicesTitle} - Hire from $${from}`;
  const description = site.seoServicesDescription;
  const images = site.seoImage ? [site.seoImage] : undefined;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `${SITE_URL}/services` },
    openGraph: { title, description, url: `${SITE_URL}/services`, type: 'website', images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

// Services saved before the banner field existed use the built-in text.
function bannerFor(service: ServiceItem): string {
  return (
    service.bannerCommand ||
    seedContent.services.find((s) => s.slug === service.slug)?.bannerCommand ||
    'ls /services'
  );
}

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
            <b>$</b> {bannerFor(service)}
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
        {service.tiers.map((tier, i) => (
          <div key={i}>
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
        {profile.whatsapp && (
          <a href={profile.whatsapp} target="_blank" rel="noopener noreferrer" className="project-link-cta">
            WhatsApp <span aria-hidden="true">&rarr;</span>
          </a>
        )}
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
  const { site } = content;
  const services = content.services.filter((s) => s.published !== false);
  const faqs = content.faqs.filter((f) => f.published !== false);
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
        price: lowestPrice([s]) ?? undefined,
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
            <span className="section-tag">{site.servicesTag}</span>
            <h1 id="services-heading" className="section-title">
              {site.servicesTitle}
            </h1>
            {site.servicesIntro && <p className="section-subtitle">{site.servicesIntro}</p>}
            <p className="section-subtitle">
              {site.servicesTrust} See <Link href="/#projects">past projects</Link> and{' '}
              <Link href="/#experience">work experience</Link> before you order.
              {minPrice !== null && ` Prices start from $${minPrice}.`}
            </p>
          </header>

          {site.servicesSteps.length > 0 && (
          <ol className="steps" aria-label="How it works">
            {site.servicesSteps.map((step, i) => (
              <li key={i}>
                <strong>{step.title}</strong> {step.text}
              </li>
            ))}
          </ol>
          )}

          <div className="services-grid">
            {services.map((service) => (
              <ServiceCard key={service.slug} service={service} profile={p} />
            ))}
          </div>
        </div>
      </section>

      {faqs.length > 0 && (
      <section id="faq" className="section" aria-labelledby="faq-heading">
        <div className="container">
          <header className="section-header reveal-item">
            <span className="section-tag">// faq</span>
            <h2 id="faq-heading" className="section-title">
              {site.faqTitle}
            </h2>
            <p className="section-subtitle">
              {site.faqSubtitle}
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
      )}

      <section id="order" className="section" aria-labelledby="order-heading">
        <div className="container">
          <div className="contact-wrapper reveal-item">
            <div className="contact-prompt">// custom project?</div>
            <h2 id="order-heading" className="contact-heading">
              {site.orderTitle}
            </h2>
            <p className="contact-text">
              {site.orderText}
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
              {p.whatsapp && (
              <a
                href={p.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                WhatsApp {p.phone}
              </a>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
