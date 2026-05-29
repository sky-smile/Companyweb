/**
 * 缓存标签常量
 * 集中管理前端 ISR 缓存刷新标签，避免命名不一致
 */
export const CACHE_TAGS = {
  // 新闻
  NEWS_LIST: 'news-list',
  newsDetail: (id: string) => `news-${id}`,

  // 公告
  ANNOUNCEMENTS_LIST: 'announcements-list',
  announcementDetail: (id: string) => `announcement-${id}`,

  // 产品
  PRODUCTS_LIST: 'products-list',
  productDetail: (id: string) => `product-${id}`,

  // 站点内容
  HOME: 'home',
  CONTACT: 'contact',
} as const;
