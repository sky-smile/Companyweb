import { useParams } from 'react-router-dom';
import { Card, Col, Form, Input, Row, Space } from 'antd';
import { PublishStatus, RichTextEditor, StatusSwitch } from '../components/common';
import { announcementService } from '../services/announcement-service';
import { CreateAnnouncementPayload } from '../types/announcement';
import { useAuthStore } from '../stores/auth-store';
import { useEditForm } from '../hooks/useEditForm';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EditPageLayout } from '../components/EditPageLayout';

export function AnnouncementEditPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const { hasPermission } = useAuthStore();

  const { form, loading, initLoading, handleSubmit, navigate } = useEditForm<CreateAnnouncementPayload>({
    id,
    isEdit,
    listPath: '/content/announcements',
    detailService: (id) => announcementService.detail(id),
    createService: (data) => announcementService.create(data),
    updateService: (id, data) => announcementService.update(id, data),
    defaultValues: { status: 0, isTop: 0 },
    successMessages: {
      create: '公告已创建',
      update: '公告已更新',
    },
  });

  if (initLoading) {
    return <LoadingSpinner />;
  }

  return (
    <EditPageLayout
      title={isEdit ? '编辑公告' : '新增公告'}
      description={isEdit ? '修改公告内容和设置' : '创建新的公司公告'}
      breadcrumbs={[
        { title: <a onClick={() => navigate('/content/announcements')}>公告管理</a> },
        { title: isEdit ? '编辑公告' : '新增公告' },
      ]}
      onBack={() => navigate('/content/announcements')}
      onSubmit={() => form.submit()}
      loading={loading}
      submitText={isEdit ? '保存修改' : '创建公告'}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        initialValues={{ status: 0, isTop: 0 }}
      >
        {/* 顶部：基础信息 */}
        <Card>
          <Form.Item label="标题" name="title" rules={[{ required: true, message: '请输入标题' }]} style={{ marginBottom: 16 }}>
            <Input placeholder="公告标题" size="large" />
          </Form.Item>
          <Form.Item label="摘要" name="summary" style={{ marginBottom: 16 }}>
            <Input.TextArea rows={2} placeholder="公告简要摘要（可选）" autoSize={{ minRows: 2, maxRows: 4 }} />
          </Form.Item>
        </Card>

        {/* 中间：正文编辑器（全宽） */}
        <Card style={{ marginTop: 16 }}>
          <Form.Item label="正文" name="content" rules={[{ required: true, message: '请输入正文内容' }]} style={{ marginBottom: 0 }}>
            <RichTextEditor height={550} placeholder="请输入公告正文..." />
          </Form.Item>
        </Card>

        {/* 底部：发布设置 */}
        <Card title="发布设置" size="small" style={{ marginTop: 16 }}>
          <Space size={24}>
            <Form.Item
              label="状态"
              name="status"
              valuePropName="value"
              getValueFromEvent={(checked: boolean) => (checked ? 1 : 0)}
              style={{ marginBottom: 0 }}
            >
              <PublishStatus canPublish={hasPermission('announcement:publish')} />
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
      </Form>
    </EditPageLayout>
  );
}
