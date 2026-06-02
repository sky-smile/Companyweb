import type { Metadata } from 'next';
import { buildMetadata } from '@/lib/seo';
import { AnnouncementListClient } from './AnnouncementListClient';

// 列表页 ISR：5 分钟重验证
export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: '公告中心',
    description: '查看企业公告、官方通知与置顶信息。',
    path: '/announcements',
  });
}

export default function AnnouncementListPage() {
  return <AnnouncementListClient />;
}
