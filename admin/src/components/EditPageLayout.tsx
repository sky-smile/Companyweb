import type { ReactNode } from 'react';
import { Button, Space, Typography, Breadcrumb } from 'antd';
import { ArrowLeftOutlined, SaveOutlined } from '@ant-design/icons';
import type { BreadcrumbItemType } from 'antd/es/breadcrumb/Breadcrumb';

interface EditPageLayoutProps {
  /** 页面标题 */
  title: string;
  /** 页面描述 */
  description?: string;
  /** 面包屑配置 */
  breadcrumbs: BreadcrumbItemType[];
  /** 返回按钮点击事件 */
  onBack: () => void;
  /** 表单提交事件 */
  onSubmit: () => void;
  /** 提交按钮加载状态 */
  loading?: boolean;
  /** 提交按钮文本 */
  submitText?: string;
  /** 返回按钮文本 */
  backText?: string;
  /** 页面内容 */
  children: ReactNode;
}

/**
 * 通用编辑页面布局组件
 * 提供统一的面包屑、标题、操作栏布局
 */
export function EditPageLayout({
  title,
  description,
  breadcrumbs,
  onBack,
  onSubmit,
  loading = false,
  submitText = '保存',
  backText = '返回列表',
  children,
}: EditPageLayoutProps) {
  return (
    <Space orientation="vertical" size={24} style={{ width: '100%' }}>
      {/* 面包屑导航 */}
      <Breadcrumb items={breadcrumbs} />

      {/* 页面标题 */}
      <div>
        <Typography.Title level={2} style={{ marginBottom: 4 }}>
          {title}
        </Typography.Title>
        {description && (
          <Typography.Text type="secondary">{description}</Typography.Text>
        )}
      </div>

      {/* 页面内容 */}
      {children}

      {/* 底部操作栏 */}
      <div
        style={{
          marginTop: 32,
          paddingTop: 24,
          borderTop: '1px solid #f0f0f0',
        }}
      >
        <Space>
          <Button icon={<ArrowLeftOutlined />} onClick={onBack}>
            {backText}
          </Button>
          <Button
            type="primary"
            icon={<SaveOutlined />}
            loading={loading}
            onClick={onSubmit}
          >
            {submitText}
          </Button>
        </Space>
      </div>
    </Space>
  );
}
