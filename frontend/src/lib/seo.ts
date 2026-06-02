import type { Metadata } from 'next';
import { fetchApi, CACHE_DURATION } from './api';

// 站点名称：优先从 API 动态获取，降级到环境变量，最后使用默认值
export const siteName = process.env.NEXT_PUBLIC_SITE_NAME ?? 'IBO Chemical';
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://127.0.0.1:3001';
const defaultDescription = '企业官网、产品展示、新闻公告与联系方式统一对外展示平台。';

/**
 * 动态获取站点名称
 * 优先从 API 获取，降级到环境变量，最后使用默认值
 */
export async function getSiteName(): Promise<string> {
  try {
    const home = await fetchApi<{ settings: Array<{ settingKey: string; settingValue: string }> }>('/public/home', {
      revalidate: CACHE_DURATION.VERY_LONG,
      tags: ['site-settings'],
    });
    const apiSiteName = home.settings.find(s => s.settingKey === 'siteName')?.settingValue;
    return apiSiteName || process.env.NEXT_PUBLIC_SITE_NAME || 'IBO Chemical';
  } catch {
    // API 失败时降级到环境变量或默认值
    return process.env.NEXT_PUBLIC_SITE_NAME || 'IBO Chemical';
  }
}

interface MetadataInput {
  title: string;
  description?: string;
  path?: string;
}

export async function buildMetadata({ title, description, path = '/' }: MetadataInput): Promise<Metadata> {
  const resolvedDescription = description?.trim() || defaultDescription;
  const currentSiteName = await getSiteName();
  const resolvedTitle = currentSiteName ? `${title} | ${currentSiteName}` : title;
  const canonicalUrl = new URL(path, siteUrl).toString();

  return {
    title: resolvedTitle,
    description: resolvedDescription,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: resolvedTitle,
      description: resolvedDescription,
      url: canonicalUrl,
      siteName: currentSiteName,
      locale: 'zh_CN',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: resolvedTitle,
      description: resolvedDescription,
    },
  };
}

export function pickDescription(...values: Array<string | null | undefined>): string {
  const firstValid = values.find((value) => typeof value === 'string' && value.trim().length > 0);
  if (!firstValid) return defaultDescription;

  // 如果内容是 HTML，去除标签提取纯文本
  const stripped = firstValid.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
  // 截取前 160 字符作为 description
  return stripped.length > 160 ? stripped.slice(0, 157) + '...' : stripped || defaultDescription;
}
