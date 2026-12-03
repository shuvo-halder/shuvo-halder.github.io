// Puts the public header and footer around every page except the admin panel,
// which has its own frame.
'use client';

import { usePathname } from 'next/navigation';

export default function SiteChrome({
  header,
  footer,
  children,
}: {
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  if (pathname === '/admin' || pathname?.startsWith('/admin/')) return <>{children}</>;
  return (
    <>
      {header}
      <main id="main-content">{children}</main>
      {footer}
    </>
  );
}
