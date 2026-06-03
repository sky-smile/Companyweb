import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Card, Col, Form, Input, Row, Select, Space } from 'antd';
import { ImageUpload, MediaPicker, ProductParametersEditor, parseParametersJson, stringifyParametersJson, PublishStatus, RichTextEditor, SortInput } from '../components/common';
import { productService } from '../services/product-service';
import { CreateProductPayload, ProductCategoryItem } from '../types/product';
import { useAuthStore } from '../stores/auth-store';
import { useEditForm } from '../hooks/useEditForm';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EditPageLayout } from '../components/EditPageLayout';

export function ProductEditPage() {
  const { id } = useParams<{ id: string }>();
  const isEdit = Boolean(id);
  const [categories, setCategories] = useState<ProductCategoryItem[]>([]);
  const [parameters, setParameters] = useState<Array<{ key: string; value: string }>>([]);
  const { hasPermission } = useAuthStore();

  // 数据加载完成后的回调：解析 parametersJson
  const handleDataLoaded = useCallback((data: CreateProductPayload) => {
    const parsedParams = parseParametersJson(data.parametersJson);
    setParameters(parsedParams);
  }, []);

  const { form, loading, initLoading, handleSubmit, navigate } = useEditForm<CreateProductPayload>({
    id,
    isEdit,
    listPath: '/content/products',
    detailService: (id) => productService.detail(id),
    createService: (data) => productService.create(data),
    updateService: (id, data) => productService.update(id, data),
    defaultValues: { status: 0, sort: 0 },
    successMessages: {
      create: '产品已创建',
      update: '产品已更新',
    },
    onDataLoaded: handleDataLoaded,
  });

  // 加载分类列表
  useEffect(() => {
    productService.listCategories().then(setCategories);
  }, []);

  // 重写 handleSubmit，注入 parametersJson
  const handleFormSubmit = async (values: CreateProductPayload) => {
    const jsonParams = stringifyParametersJson(parameters);
    const submitData: CreateProductPayload = {
      ...values,
      parametersJson: jsonParams || undefined,
    };
    await handleSubmit(submitData);
  };

  if (initLoading) {
    return <LoadingSpinner />;
  }

  return (
    <EditPageLayout
      title={isEdit ? '编辑产品' : '新增产品'}
      description={isEdit ? '修改产品信息和设置' : '创建新的产品条目'}
      breadcrumbs={[
        { title: <a onClick={() => navigate('/content/products')}>产品管理</a> },
        { title: isEdit ? '编辑产品' : '新增产品' },
      ]}
      onBack={() => navigate('/content/products')}
      onSubmit={() => form.submit()}
      loading={loading}
      submitText={isEdit ? '保存修改' : '创建产品'}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleFormSubmit}
        initialValues={{ status: 0, sort: 0 }}
      >
        {/* 顶部：基础信息（紧凑排列） */}
        <Card>
          <Form.Item label="产品名称" name="name" rules={[{ required: true, message: '请输入产品名称' }]} style={{ marginBottom: 16 }}>
            <Input placeholder="产品名称" size="large" />
          </Form.Item>
          <Form.Item label="摘要" name="summary" style={{ marginBottom: 16 }}>
            <Input.TextArea rows={2} placeholder="产品简要摘要（可选）" autoSize={{ minRows: 2, maxRows: 4 }} />
          </Form.Item>
          <Row gutter={16}>
            <Col xs={24} sm={12} md={8}>
              <Form.Item label="分类" name="categoryId" rules={[{ required: true, message: '请选择分类' }]} style={{ marginBottom: 0 }}>
                <Select
                  placeholder="选择产品分类"
                  size="large"
                  options={categories.map((item) => ({ label: item.name, value: item.id }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Form.Item label="Slug" name="slug" rules={[{ required: true, message: '请输入 slug' }]} style={{ marginBottom: 0 }}>
                <Input placeholder="如：product-a12" size="large" />
              </Form.Item>
            </Col>
          </Row>
        </Card>

        {/* 中间：正文编辑器（全宽） */}
        <Card style={{ marginTop: 16 }}>
          <Form.Item label="详细描述" name="content" style={{ marginBottom: 0 }}>
            <RichTextEditor height={550} placeholder="请输入产品详细描述..." />
          </Form.Item>
        </Card>

        {/* 底部：左侧（参数+发布设置） 右侧（图片） */}
        <Row gutter={16} style={{ marginTop: 16 }}>
          <Col xs={24} lg={14}>
            <Card title="产品参数" size="small" style={{ marginBottom: 16 }}>
              <Form.Item
                name="parametersJson"
                tooltip="添加产品的技术参数，如纯度、包装规格、存储条件等"
                style={{ marginBottom: 0 }}
              >
                <ProductParametersEditor
                  value={parameters}
                  onChange={setParameters}
                  placeholder={{ key: '参数名称', value: '参数值' }}
                />
              </Form.Item>
            </Card>
            <Card title="发布设置" size="small">
              <Space size={24}>
                <Form.Item
                  label="状态"
                  name="status"
                  valuePropName="value"
                  getValueFromEvent={(checked: boolean) => (checked ? 1 : 0)}
                  style={{ marginBottom: 0 }}
                >
                  <PublishStatus canPublish={hasPermission('product:publish')} />
                </Form.Item>

                <Form.Item label="排序" name="sort" style={{ marginBottom: 0 }}>
                  <SortInput />
                </Form.Item>
              </Space>
            </Card>
          </Col>
          <Col xs={24} lg={10}>
            <Card title="产品图片" size="small">
              <Form.Item label="产品图片（最多5张）" name="imagesJson">
                <ImageUpload mode="multi" folder="products" accept="image/*" maxCount={5} />
              </Form.Item>

              <Form.Item label="从媒体库选择" style={{ marginBottom: 0 }}>
                <MediaPicker folder="products" />
              </Form.Item>
            </Card>
          </Col>
        </Row>
      </Form>
    </EditPageLayout>
  );
}
