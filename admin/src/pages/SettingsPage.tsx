import { Form, Input, Button, Card, Space, Typography } from 'antd';
import { LockOutlined, SaveOutlined } from '@ant-design/icons';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../stores/auth-store';
import { adminUserService } from '../services/admin-user-service';
import { authService } from '../services/auth-service';
import { useMessage } from '../hooks/useMessage';
import { getErrorMessage } from '../lib/error-utils';

interface ChangePasswordPayload {
  oldPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export function SettingsPage() {
  const navigate = useNavigate();
  const [form] = Form.useForm<ChangePasswordPayload>();
  const [loading, setLoading] = useState(false);
  const message = useMessage();
  const { profile, setProfile } = useAuthStore();

  async function handleChangePassword(values: ChangePasswordPayload) {
    if (values.newPassword !== values.confirmPassword) {
      message.error('两次输入的密码不一致');
      return;
    }

    setLoading(true);
    try {
      await adminUserService.changePassword(values.oldPassword, values.newPassword);
      message.success('密码修改成功，其他设备已自动登出');
      // 后端已返回新 token（httpOnly Cookie），无需跳转登录
      // 刷新当前页面状态
      const updatedProfile = await authService.getProfile();
      setProfile(updatedProfile);
    } catch (error) {
      message.error(getErrorMessage(error, '修改密码失败，请重试'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Space orientation="vertical" size={20} style={{ display: 'flex' }}>
      <div>
        <Typography.Title level={2} style={{ marginBottom: 8 }}>账号设置</Typography.Title>
        <Typography.Text type="secondary">修改密码和账号安全设置。</Typography.Text>
      </div>

      <Card title="修改密码">
        <Form
          form={form}
          layout="vertical"
          onFinish={handleChangePassword}
          style={{ maxWidth: 480 }}
        >
          <Form.Item
            label="当前密码"
            name="oldPassword"
            rules={[{ required: true, message: '请输入当前密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="请输入当前密码"
            />
          </Form.Item>

          <Form.Item
            label="新密码"
            name="newPassword"
            rules={[
              { required: true, message: '请输入新密码' },
              { min: 10, message: '新密码至少 10 个字符' },
              {
                pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
                message: '新密码需包含大小写字母和数字',
              },
            ]}
            hasFeedback
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="请输入新密码（至少 10 个字符，需大小写字母和数字）"
            />
          </Form.Item>

          <Form.Item
            label="确认新密码"
            name="confirmPassword"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: '请再次输入新密码' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('两次输入的密码不一致'));
                },
              }),
            ]}
            hasFeedback
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="请再次输入新密码"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              icon={<SaveOutlined />}
              loading={loading}
            >
              修改密码
            </Button>
          </Form.Item>
        </Form>
      </Card>

      <Card title="账号信息">
        <Typography.Paragraph>
          <Typography.Text strong>用户名：</Typography.Text>
          {profile?.username || '-'}
        </Typography.Paragraph>
        <Typography.Paragraph>
          <Typography.Text strong>角色：</Typography.Text>
          {profile?.roles.join(', ') || '未分配'}
        </Typography.Paragraph>
        <Typography.Paragraph>
          <Typography.Text strong>超级管理员：</Typography.Text>
          {profile?.isSuperAdmin ? '是' : '否'}
        </Typography.Paragraph>
      </Card>
    </Space>
  );
}
