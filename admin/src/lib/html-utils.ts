/**
 * 清理 HTML — 保留必要的结构性属性（图片宽高、表格边框等）
 * 仅移除危险标签和样式，保留富媒体内容
 * 使用 DOMPurify 库提供浏览器兼容的 XSS 防护
 */

import DOMPurify, { type Config } from 'dompurify';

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
  'font', // 保留 font 标签以兼容旧内容
];

/** 允许保留的属性（白名单） */
const ALLOWED_ATTR = [
  'href', 'target', 'rel',
  'src', 'alt', 'width', 'height',
  'colspan', 'rowspan',
  'color', 'face', 'size',
  'style',
];

/** 允许在 style 属性中使用的 CSS 属性 */
const ALLOWED_STYLE_PROPS = ['text-align', 'margin-left'];

/**
 * 清理 HTML 内容
 * - 移除不在白名单中的标签（保留内部文本）
 * - 移除不在白名单中的属性
 * - 保留必要的行内样式（颜色、字体等）
 * - 防护 XSS 攻击（script、iframe、事件处理器等）
 */
export function sanitizeHtml(html: string): string {
  if (!html || typeof html !== 'string') return '';

  const config: Config = {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
  };

  // DOMPurify 3.x 不支持 ALLOWED_STYLE_PROPS 配置项，
  // 需要通过钩子过滤 style 属性中不允许的 CSS 属性
  DOMPurify.addHook('uponSanitizeAttribute', (_node, data) => {
    if (data.attrName === 'style' && data.attrValue) {
      // 解析并只保留允许的 CSS 属性
      const filtered = data.attrValue
        .split(';')
        .map((prop) => prop.trim())
        .filter((prop) => {
          const name = prop.split(':')[0]?.trim().toLowerCase();
          return name && ALLOWED_STYLE_PROPS.includes(name);
        })
        .join('; ');

      data.attrValue = filtered;
    }
  });

  let result = DOMPurify.sanitize(html, config);

  // 移除钩子，避免影响后续调用
  DOMPurify.removeAllHooks();

  // 清理多余空行
  result = result.replace(/(<br\s*\/?>\s*){3,}/gi, '<br><br>');

  return result.trim();
}
