import type { Metadata, Viewport } from 'next';
import './globals.css';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import ScrollChrome from '../components/ScrollChrome';
import ScrollReveal from '../components/ScrollReveal';
import { getContent } from '../lib/content';
import SiteChrome from '../components/SiteChrome';
import { SITE_URL } from '../lib/seed-data';
import { section, SECTIONS } from '../lib/site-settings';

// Same theme-color as the static site's head; Navbar updates it on toggle.
export const viewport: Viewport = { themeColor: '#0a0e17' };

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getContent();
  const title = site.seoTitle;
  const description = site.seoDescription;
  return {
  metadataBase: new URL(SITE_URL),
  title: {
    default: title,
    template: '%s | Shuvo Halder',
  },
  description,
  authors: [{ name: 'Shuvo Halder' }],
  robots: { index: true, follow: true, 'max-image-preview': 'large' },
  // Same as the static site's head.
  verification: site.googleVerification ? { google: site.googleVerification } : undefined,
  // Hotlinked from the static site: the GitHub push tools reject binary
  // uploads, same as the hero photo.
  icons: {
    icon: [
      { url: 'https://shuvo-halder.github.io/favicon.svg', type: 'image/svg+xml' },
      { url: 'https://shuvo-halder.github.io/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: 'https://shuvo-halder.github.io/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: 'https://shuvo-halder.github.io/apple-touch-icon.png',
  },
  // Served locally from /public so the browser never fetches the manifest
  // cross-origin from github.io (GitHub Pages answers
  // Access-Control-Allow-Origin: * and the fetch uses credentials, which
  // Chrome blocks — that was the CORS error in the login-page console).
  manifest: '/site.webmanifest',
  openGraph: {
    type: 'website',
    siteName: 'Shuvo Halder Portfolio',
    url: SITE_URL,
    title,
    description,
    locale: 'en_US',
    images: site.seoImage ? [{ url: site.seoImage, width: 1200, height: 630, alt: title }] : undefined,
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: site.seoImage ? [site.seoImage] : undefined,
  },
};
}

// Set the saved theme before first paint to avoid a flash.
// Key 'portfolio-theme', OS prefers-color-scheme fallback, dark = no attribute.
const themeScript = `(function(){try{var s=localStorage.getItem('portfolio-theme');var t=s==='light'||s==='dark'?s:(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');if(t==='light'){document.documentElement.setAttribute('data-theme','light');}}catch(e){}})();`;

// Reveal animations are gated on this class, exactly like the static site.
const jsClassScript = `document.documentElement.classList.add('js');`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const content = await getContent();
  const { site } = content;
  const hidden = SECTIONS.filter((s) => !section(site, s.id).show).map((s) => `/#${s.id}`);
  const personLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Person',
        '@id': `${SITE_URL}/#person`,
        name: content.profile.name,
        url: SITE_URL,
        image: content.profile.imageUrl,
        jobTitle: content.profile.role,
        description: content.profile.tagline,
        email: content.profile.email,
        address: { '@type': 'PostalAddress', addressLocality: 'Dhaka', addressCountry: 'BD' },
        worksFor: { '@type': 'Organization', name: site.employer },
        alumniOf: { '@type': 'EducationalOrganization', name: site.school },
        sameAs: [content.profile.github, content.profile.linkedin, content.profile.devto].filter(Boolean),
        knowsAbout: [
          'Cloud Infrastructure', 'OpenStack', 'Proxmox VE', 'VMware ESXi', 'Ceph Storage',
          'Kubernetes', 'Docker', 'Linux Administration', 'Bash Scripting', 'DevOps', 'CI/CD',
          'Computer Networking', 'BGP', 'OSPF', 'VLAN', 'MikroTik', 'Postfix',
        ],
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: SITE_URL,
        name: 'Shuvo Halder Portfolio',
        description: content.profile.tagline,
        publisher: { '@id': `${SITE_URL}/#person` },
        inLanguage: 'en',
      },
    ],
  };

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(personLd) }} />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script dangerouslySetInnerHTML={{ __html: jsClassScript }} />
      </head>
      <body>
        <SiteChrome
          header={
            <>
              <a href="#main-content" className="skip-link">
                Skip to main content
              </a>
              <Navbar
                brand={{ user: site.brandUser, host: site.brandHost, path: site.brandPath }}
                hidden={hidden}
              />
              <div className="navbar-spacer" aria-hidden="true" />
            </>
          }
          footer={
            <>
              <Footer profile={content.profile} text={site.footerText} showAdmin={site.showAdminLink} />
              <ScrollChrome />
              <ScrollReveal />
            </>
          }
        >
          {children}
        </SiteChrome>
      </body>
    </html>
  );
}
