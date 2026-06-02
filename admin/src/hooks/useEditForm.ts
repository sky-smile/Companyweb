import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Form } from 'antd';
import type { FormInstance } from 'antd';
import { useMessage } from './useMessage';

interface UseEditFormConfig<T> {
  /** 实体 ID（编辑模式） */
  id: string | undefined;
  /** 是否为编辑模式 */
  isEdit: boolean;
  /** 列表页路径（用于返回和失败跳转） */
  listPath: string;
  /** 加载详情的服务函数 */
  detailService: (id: string) => Promise<T>;
  /** 创建实体的服务函数 */
  createService: (data: Partial<T>) => Promise<unknown>;
  /** 更新实体的服务函数 */
  updateService: (id: string, data: Partial<T>) => Promise<unknown>;
  /** 数据加载完成后的回调（用于额外处理） */
  onDataLoaded?: (data: T) => void;
  /** 新增模式的默认值 */
  defaultValues?: Partial<T>;
  /** 自定义成功消息 */
  successMessages?: {
    create?: string;
    update?: string;
  };
}

interface UseEditFormResult<T> {
  /** 表单实例 */
  form: FormInstance<T>;
  /** 提交加载状态 */
  loading: boolean;
  /** 初始数据加载状态 */
  initLoading: boolean;
  /** 表单提交处理函数 */
  handleSubmit: (values: T) => Promise<void>;
  /** 导航函数 */
  navigate: ReturnType<typeof useNavigate>;
}

/**
 * 通用编辑表单 Hook
 * 封装 CRUD 编辑页面的共同逻辑：数据加载、表单管理、提交保存
 */
export function useEditForm<T extends Record<string, unknown>>({
  id,
  isEdit,
  listPath,
  detailService,
  createService,
  updateService,
  onDataLoaded,
  defaultValues = {},
  successMessages = {},
}: UseEditFormConfig<T>): UseEditFormResult<T> {
  const [form] = Form.useForm<T>();
  const navigate = useNavigate();
  const message = useMessage();
  const [loading, setLoading] = useState(false);
  const [initLoading, setInitLoading] = useState(isEdit);

  // 数据加载
  useEffect(() => {
    async function loadData() {
      if (isEdit && id) {
        setInitLoading(true);
        try {
          const detail = await detailService(id);
          form.setFieldsValue(detail as any);
          onDataLoaded?.(detail);
        } catch {
          message.error('加载数据失败');
          navigate(listPath);
        } finally {
          setInitLoading(false);
        }
      } else {
        form.setFieldsValue(defaultValues as any);
      }
    }
    void loadData();
  }, [id, isEdit]); // eslint-disable-line react-hooks/exhaustive-deps

  // 提交处理
  const handleSubmit = async (values: T) => {
    setLoading(true);
    try {
      if (isEdit && id) {
        await updateService(id, values);
        message.success(successMessages.update || '已更新');
      } else {
        await createService(values);
        message.success(successMessages.create || '已创建');
      }
      navigate(listPath);
    } catch {
      message.error(isEdit ? '更新失败' : '创建失败');
    } finally {
      setLoading(false);
    }
  };

  return {
    form,
    loading,
    initLoading,
    handleSubmit,
    navigate,
  };
}
