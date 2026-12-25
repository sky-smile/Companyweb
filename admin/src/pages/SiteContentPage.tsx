import { useEffect, useState } from 'react';
import { Button, Card, Form, Input, Space, Tabs, Typography } from 'antd';
import { SaveOutlined } from '@ant-design/icons';
import { RichTextEditor } from '../components/common';
import { siteContentService } from '../services/site-content-service';
import { SitePageItem } from '../types/site-content';
import { useMessage } from '../hooks/useMessage';

export function SiteContentPage() {
  const [pageForm] = Form.useForm<SitePageItem>();
  const [currentPageKey, setCurrentPageKey] = useState('home');
  const message = useMessage();

  async function loadPage(pageKey: string) {
    const page = await siteContentService.getSitePage(pageKey);
    pageForm.resetFields();
    pageForm.setFieldsValue(page);
  }

  async function handleSavePage(values: SitePageItem) {
    await siteContentService.updateSitePage(currentPageKey, values);
    message.success('页面内容已保存');
    void loadPage(currentPageKey);
  }

  useEffect(() => {
    void loadPage('home');
  }, []);

  return (
    <Space orientation="vertical" size={20} style={{ display: 'flex' }}>
      <div>
        <Typography.Title level={2} style={{ marginBottom: 8 }}>页面内容</Typography.Title>
        <Typography.Text type="secondary">
          首页企业介绍为品牌固定文案，不在后台维护；此处仅保留首页 SEO 信息和联系我们页面内容。Banner 管理和站点设置请在左侧菜单中操作。
        </Typography.Text>
      </div>

      <Tabs
        onChange={(key) => {
          if (['home', 'contact'].includes(key)) {
            setCurrentPageKey(key);
            void loadPage(key);
          }
        }}
        items={[
          {
            key: 'home',
            label: '首页内容',
            children: (
              <Card extra={<Button icon={<SaveOutlined />} type="primary" onClick={() => void pageForm.submit()}>保存页面</Button>}>
                <Form layout="vertical" form={pageForm} onFinish={handleSavePage}>
                  <Form.Item
                    label="标题"
                    name="title"
                    rules={[{ required: true, message: '请输入标题' }]}
                    tooltip="SEO 标题未填写时作为页面标题"
                  >
                    <Input placeholder="页面标题" />
                  </Form.Item>
                  <Form.Item label="SEO 标题" name="seoTitle">
                    <Input placeholder="搜索引擎显示的标题" />
                  </Form.Item>
                  <Form.Item label="SEO 描述" name="seoDescription">
                    <Input.TextArea rows={3} placeholder="搜索引擎显示的描述" />
                  </Form.Item>
                </Form>
              </Card>
            ),
          },
          {
            key: 'contact',
            label: '联系我们',
            children: (
              <Card extra={<Button icon={<SaveOutlined />} type="primary" onClick={() => void pageForm.submit()}>保存页面</Button>}>
                <Form layout="vertical" form={pageForm} onFinish={handleSavePage}>
                  <Form.Item label="标题" name="title" rules={[{ required: true, message: '请输入标题' }]}>
                    <Input placeholder="页面标题" />
                  </Form.Item>
                  <Form.Item label="正文" name="content">
                    <RichTextEditor height={500} placeholder="请输入联系我们内容..." />
                  </Form.Item>
                  <Form.Item label="SEO 标题" name="seoTitle">
                    <Input placeholder="搜索引擎显示的标题" />
                  </Form.Item>
                  <Form.Item label="SEO 描述" name="seoDescription" tooltip="SEO 描述为空时将使用正文内容作为补充">
                    <Input.TextArea rows={3} placeholder="搜索引擎显示的描述" />
                  </Form.Item>
                </Form>
              </Card>
            ),
          },
        ]}
      />
    </Space>
  );
}
