import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, Col, Form, Input, Row, Select, Space } from 'antd';
import { ImageUpload, MediaPicker, PublishStatus, RichTextEditor, StatusSwitch } from '../components/common';
import { newsService } from '../services/news-service';
import { CreateNewsPayload, NewsCategoryItem } from '../types/news';
import { useAuthStore } from '../stores/auth-store';
import { useEditForm } from '../hooks/useEditForm';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EditPageLayout } from '../components/EditPageLayout';

export function NewsEditPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const [categories, setCategories] = useState<NewsCategoryItem[]>([]);
  const { hasPermission } = useAuthStore();

  const { form, loading, initLoading, handleSubmit, navigate } = useEditForm<CreateNewsPayload>({
    id,
    isEdit,
    listPath: '/content/news',
    detailService: (id) => newsService.detail(id),
    createService: (data) => newsService.create(data),
    updateService: (id, data) => newsService.update(id, data),
    defaultValues: { status: 0, isTop: 0 },
    successMessages: {
      create: '新闻已创建',
      update: '新闻已更新',
    },
  });

  // 加载分类列表
  useEffect(() => {
    newsService.listCategories().then(setCategories);
  }, []);

  if (initLoading) {
    return <LoadingSpinner />;
  }

  return (
    <EditPageLayout
      title={isEdit ? '编辑新闻' : '新增新闻'}
      description={isEdit ? '修改新闻内容和设置' : '创建新的新闻文章'}
      breadcrumbs={[
        { title: <a onClick={() => navigate('/content/news')}>新闻管理</a> },
        { title: isEdit ? '编辑新闻' : '新增新闻' },
      ]}
      onBack={() => navigate('/content/news')}
      onSubmit={() => form.submit()}
      loading={loading}
      submitText={isEdit ? '保存修改' : '创建新闻'}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{ status: 0, isTop: 0 }}
      >
        {/* 顶部：基础信息（紧凑排列） */}
        <Card>
          <Form.Item label="标题" name="title" rules={[{ required: true, message: '请输入标题' }]} style={{ marginBottom: 16 }}>
            <Input placeholder="新闻标题" size="large" />
          </Form.Item>
          <Form.Item label="摘要" name="summary" style={{ marginBottom: 16 }}>
            <Input.TextArea rows={2} placeholder="新闻简要摘要（可选）" autoSize={{ minRows: 2, maxRows: 4 }} />
          </Form.Item>
          <Row gutter={16}>
            <Col xs={24} sm={12} md={8}>
              <Form.Item label="分类" name="categoryId" rules={[{ required: true, message: '请选择分类' }]} style={{ marginBottom: 0 }}>
                <Select
                  placeholder="选择分类"
                  size="large"
                  options={categories.map((item) => ({ label: item.name, value: item.id }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Form.Item label="Slug" name="slug" rules={[{ required: true, message: '请输入 slug' }]} style={{ marginBottom: 0 }}>
                <Input placeholder="如：news-2024-01-01" size="large" />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        {/* 中间：正文编辑器（全宽） */}
        <Card style={{ marginTop: 16 }}>
          <Form.Item label="正文" name="content" rules={[{ required: true, message: '请输入正文内容' }]} style={{ marginBottom: 0 }}>
            <RichTextEditor height={550} placeholder="请输入新闻正文..." />
          </Form.Item>
        </Card>

        {/* 底部：发布设置与封面（并排） */}
        <Row gutter={16} style={{ marginTop: 16 }}>
          <Col xs={24} lg={12}>
            <Card title="发布设置" size="small" style={{ marginBottom: 16 }}>
              <Space size={24}>
                <Form.Item
                  label="状态"
                  name="status"
                  valuePropName="value"
                  getValueFromEvent={(checked: boolean) => (checked ? 1 : 0)}
                  style={{ marginBottom: 0 }}
                >
                  <PublishStatus canPublish={hasPermission('news:publish')} />
                </Form.Item>

                <Form.Item
                  label="置顶"
                  name="isTop"
                  getValueFromEvent={(checked: boolean) => (checked ? 1 : 0)}
                  style={{ marginBottom: 0 }}
                >
                  <StatusSwitch checkedLabel="置顶" uncheckedLabel="普通" />
                </Form.Item>
              </Space>
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card title="封面图片" size="small">
              <Form.Item label="从媒体库选择" name="coverImage">
                <MediaPicker folder="news" />
              </Form.Item>

              <Form.Item label="或上传新图片" style={{ marginBottom: 0 }}>
                <ImageUpload
                  mode="single"
                  folder="news"
                  accept="image/*"
                  onChange={(url) => form.setFieldValue('coverImage', url)}
                />
              </Form.Item>
            </Card>
          </Col>
        </Row>
      </Form>
    </EditPageLayout>
  );
}
