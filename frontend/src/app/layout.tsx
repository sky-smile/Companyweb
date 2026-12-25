import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';
import { buildMetadata, siteUrl } from '@/lib/seo';
import { OrganizationJsonLd } from '@/components/JsonLd';
import { publicService } from '@/services/public-service';
import { BackToTop } from '@/components/BackToTop';

// 加载 Inter 字体
const inter = localFont({
  src: './fonts/Inter-latin.woff2',
  display: 'swap',
  variable: '--font-inter',
  weight: '100 900',
});

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: '企业官网',
    description: '企业官网、产品展示、新闻公告与联系方式统一对外展示平台。',
    path: '/',
  });
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // 获取站点设置
  let siteName = '';
  let siteLogo = '';
  let contactPhone = '';
  let contactEmail = '';
  let contactAddress = '';
  let copyrightText = '';
  let icpNumber = '';
  let publicSecurityNumber = '';
  let publicSecurityUrl = '';
  let beianIcon = '';
  try {
    const settings = await publicService.getHome();
    siteName = settings.settings.find(s => s.settingKey === 'siteName')?.settingValue || '';
    siteLogo = settings.settings.find(s => s.settingKey === 'siteLogo')?.settingValue || '';
    contactPhone = settings.settings.find(s => s.settingKey === 'contactPhone')?.settingValue || '';
    contactEmail = settings.settings.find(s => s.settingKey === 'contactEmail')?.settingValue || '';
    contactAddress = settings.settings.find(s => s.settingKey === 'contactAddress')?.settingValue || '';
    copyrightText = settings.settings.find(s => s.settingKey === 'copyrightText')?.settingValue || '';
    icpNumber = settings.settings.find(s => s.settingKey === 'icpNumber')?.settingValue || '';
    publicSecurityNumber = settings.settings.find(s => s.settingKey === 'publicSecurityNumber')?.settingValue || '';
    publicSecurityUrl = settings.settings.find(s => s.settingKey === 'publicSecurityUrl')?.settingValue || '';
    beianIcon = settings.settings.find(s => s.settingKey === 'beianIcon')?.settingValue || '';
  } catch (error) {
    console.error('Failed to load site settings:', error);
  }

  return (
    <html lang="zh-CN" className={inter.variable} data-scroll-behavior="smooth">
      <body style={{ margin: 0, padding: 0 }}>
        <SiteHeader />
        <main style={{ margin: 0, padding: 0 }}>{children}</main>
        <SiteFooter
          siteName={siteName}
          siteLogo={siteLogo}
          contactPhone={contactPhone}
          contactEmail={contactEmail}
          contactAddress={contactAddress}
          copyrightText={copyrightText}
          icpNumber={icpNumber}
          publicSecurityNumber={publicSecurityNumber}
          publicSecurityUrl={publicSecurityUrl}
          beianIcon={beianIcon}
        />
        <BackToTop />

        {/* Organization JSON-LD */}
        <OrganizationJsonLd
          name={siteName || 'CompanyWeb'}
          url={siteUrl}
          description="企业官网、产品展示、新闻公告与联系方式统一对外展示平台。"
        />
      </body>
    </html>
  );
}
