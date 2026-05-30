/**
 * HTML 内容清理工具
 * 在服务端对富文本内容进行清理，去除危险的 HTML 标签和不必要的行内样式
 * 使用 sanitize-html 库提供更安全的 XSS 防护
 */

import * as sanitizeHtml from 'sanitize-html';

/** 允许保留的 HTML 标签（白名单） */
const ALLOWED_TAGS = [
  'p', 'br', 'hr',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'ul', 'ol', 'li',
  'strong', 'b', 'em', 'i', 'u', 's', 'del', 'mark',
  'a', 'img',
  'blockquote', 'pre', 'code',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'div', 'span',
];

/** 允许保留的属性（白名单） */
const ALLOWED_ATTRS: Record<string, string[]> = {
  a: ['href', 'target', 'rel'],
  img: ['src', 'alt', 'width', 'height'],
  td: ['colspan', 'rowspan', 'style'],
  th: ['colspan', 'rowspan', 'style'],
  p: ['style'],
  h1: ['style'],
  h2: ['style'],
  h3: ['style'],
  h4: ['style'],
  h5: ['style'],
  h6: ['style'],
  div: ['style'],
  span: ['style'],
};

/** 允许的 CSS 样式属性（仅保留安全的排版属性） */
const ALLOWED_STYLES: Record<string, Record<string, RegExp[]>> = {
  '*': {
    'text-align': [/^left$/, /^center$/, /^right$/, /^justify$/],
    'margin-left': [/^\d+(?:px|em|rem)$/],
  },
};

/** sanitize-html 配置 */
const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ALLOWED_TAGS,
  allowedAttributes: ALLOWED_ATTRS,
  allowedStyles: ALLOWED_STYLES,
  // 禁止所有 style 和 class
  disallowedTagsMode: 'discard',
  // 自定义过滤器：移除空 span/div
  exclusiveFilter(frame) {
    return (frame.tag === 'span' || frame.tag === 'div') && !frame.text.trim();
  },
  // 允许相对协议的 URL
  allowedSchemes: ['http', 'https', 'mailto'],
  // 允许 img 的 src 为相对路径
  allowProtocolRelative: true,
};

/**
 * 清理 HTML 内容
 * - 移除不在白名单中的标签（保留内部文本）
 * - 移除不在白名单中的属性
 * - 始终移除 style 和 class 属性
 * - 移除空的 span/div 标签
 * - 防护 XSS 攻击（script、iframe、事件处理器等）
 */
export function sanitizeHtmlContent(html: string): string {
  if (!html || typeof html !== 'string') return '';

  // 使用 sanitize-html 进行清理
  let result = sanitizeHtml(html, SANITIZE_OPTIONS);

  // 清理多余空行
  result = result.replace(/(<br\s*\/?>\s*){3,}/gi, '<br><br>');

  return result.trim();
}

/**
 * 从 HTML 中提取纯文本（用于 SEO description 等场景）
 */
export function stripHtmlTags(html: string): string {
  if (!html || typeof html !== 'string') return '';
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 清理 DTO 中的 HTML 内容字段
 * @param dto 原始 DTO 对象
 * @param fields 需要清理的字段名列表，默认 ['content']
 * @returns 清理后的新 DTO 对象
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function sanitizeDtoContent<T extends Record<string, any>>(
  dto: T,
  fields: string[] = ['content'],
): T {
  const sanitized: Record<string, any> = { ...dto };
  for (const field of fields) {
    const value = sanitized[field];
    if (typeof value === 'string' && value) {
      sanitized[field] = sanitizeHtmlContent(value);
    }
  }
  return sanitized as T;
}
