'use client';

import { useState, useEffect, useRef } from 'react';

interface RichContentProps {
  content: string;
  className?: string;
  fallback?: string;
  style?: React.CSSProperties;
}

/** 允许在 style 属性中保留的 CSS 属性 */
const ALLOWED_STYLE_PROPS = ['text-align', 'margin-left'];

const DOM_PURIFY_CONFIG = {
  ALLOWED_TAGS: [
    'p', 'br', 'hr',
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'ul', 'ol', 'li',
    'strong', 'b', 'em', 'i', 'u', 's', 'del', 'mark',
    'a', 'img',
    'blockquote', 'pre', 'code',
    'table', 'thead', 'tbody', 'tr', 'th', 'td',
    'div', 'span',
  ],
  ALLOWED_ATTR: [
    'href', 'target', 'rel',
    'src', 'alt', 'width', 'height',
    'colspan', 'rowspan',
    'class', 'style',
  ],
  // 注意：DOMPurify 3.x 不支持 ALLOWED_STYLE_PROPS 配置项，
  // 需要通过 uponSanitizeAttribute 钩子过滤 CSS 属性
  ALLOWED_URI_REGEXP: /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp):|[^a-z]|[a-z+.\-]+(?:[^a-z+.\-:]|$))/i,
  ADD_ATTR: ['target'],
  FORCE_BODY: true,
};

function ensureImgAlt(html: string): string {
  return html.replace(/(<img(?![^>]*?\s+alt=)[^>]*)>/gi, '$1 alt="">');
}

function wrapTables(html: string): string {
  return html.replace(/<table\b[\s\S]*?<\/table>/gi, (match) => {
    return `<div style="overflow-x:auto;">${match}</div>`;
  });
}

export function RichContent({ content, className, fallback = '内容待补充。', style }: RichContentProps) {
  const [sanitized, setSanitized] = useState<string | null>(null);
  const prevContentRef = useRef<string>(content);
  const isHtml = /<[a-z][\s\S]*>/i.test(content);

  useEffect(() => {
    if (!content || !isHtml) {
      setSanitized(null);
      prevContentRef.current = content;
      return;
    }

    // 内容未变化时不做处理，避免闪烁
    if (content === prevContentRef.current && sanitized !== null) {
      return;
    }

    let active = true;
    // 仅在内容真正变化时才清空，保留旧内容直到新内容就绪

    import('dompurify').then((mod) => {
      if (!active) return;
      const DOMPurify = mod.default;

      // DOMPurify 3.x 不支持 ALLOWED_STYLE_PROPS，通过钩子过滤 CSS 属性
      DOMPurify.addHook('uponSanitizeAttribute', (_node, data) => {
        if (data.attrName === 'style' && data.attrValue) {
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

      const clean = DOMPurify.sanitize(content, DOM_PURIFY_CONFIG);
      setSanitized(wrapTables(ensureImgAlt(clean)));
      prevContentRef.current = content;

      DOMPurify.removeAllHooks();
    });

    return () => {
      active = false;
    };
  }, [content, isHtml, sanitized]);

  if (!content || content.trim().length === 0) {
    return (
      <div className={className} style={{ lineHeight: 1.9, color: 'rgba(29, 20, 15, 0.7)', ...style }}>
        {fallback}
      </div>
    );
  }

  if (isHtml) {
    return (
      <div
        className={`rich-content ${className || ''}`}
        dangerouslySetInnerHTML={sanitized === null ? undefined : { __html: sanitized }}
        style={{ lineHeight: 1.9, ...style }}
      />
    );
  }

  return (
    <div
      className={className}
      style={{ lineHeight: 1.9, whiteSpace: 'pre-wrap', color: 'rgba(29, 20, 15, 0.7)', ...style }}
    >
      {content}
    </div>
  );
}
