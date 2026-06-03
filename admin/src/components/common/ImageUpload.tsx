import { useEffect, useRef, useState } from 'react';
import { Button, Image, Input, Space, Upload } from 'antd';
import { DeleteOutlined, InboxOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import { uploadService } from '../../services/upload-service';
import { useMessage } from '../../hooks/useMessage';

interface ImageUploadProps {
  /** 上传模式：single=单图，multi=多图 */
  mode: 'single' | 'multi';
  /** 当前值：单图模式为 URL 字符串，多图模式为 JSON 字符串（URL 数组） */
  value?: string;
  /** 值变化回调 */
  onChange?: (value: string) => void;
  /** 上传目录 */
  folder: string;
  /** 接受的文件类型 */
  accept?: string;
  /** 最大文件大小（字节），默认 10MB */
  maxFileSize?: number;
  /** 多图模式最大数量，默认 5 */
  maxCount?: number;
  /** 是否显示预览（单图模式），默认 true */
  showPreview?: boolean;
  /** 是否禁用 */
  disabled?: boolean;
  /** 按钮文本（单图模式） */
  buttonText?: string;
  /** 自定义样式类名 */
  className?: string;
}

export function ImageUpload({
  mode,
  value,
  onChange,
  folder,
  accept = 'image/*',
  maxFileSize = 10 * 1024 * 1024, // 10MB
  maxCount = 5,
  showPreview = true,
  disabled = false,
  buttonText = '上传图片',
  className,
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const message = useMessage();

  // 多图模式状态
  const [imageUrls, setImageUrls] = useState<string[]>([]);

  // 单图模式状态
  const [fileUrl, setFileUrl] = useState<string>('');

  // 初始化值
  useEffect(() => {
    if (mode === 'multi') {
      if (value) {
        try {
          const parsed = JSON.parse(value);
          if (Array.isArray(parsed)) {
            setImageUrls(parsed);
          } else {
            setImageUrls([]);
          }
        } catch {
          // 如果不是有效的 JSON，当作单个 URL 处理
          setImageUrls(value ? [value] : []);
        }
      } else {
        setImageUrls([]);
      }
    } else {
      setFileUrl(value || '');
    }
  }, [value, mode]);

  // 文件大小验证
  const handleBeforeUpload = (file: File): boolean => {
    if (file.size > maxFileSize) {
      message.error(`文件大小不能超过 ${Math.round(maxFileSize / 1024 / 1024)}MB`);
      return false;
    }
    if (mode === 'multi' && imageUrls.length >= maxCount) {
      message.error(`最多只能上传 ${maxCount} 张图片`);
      return false;
    }
    return true;
  };

  // 上传文件
  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const result = accept.startsWith('image')
        ? await uploadService.uploadImage(file, folder)
        : await uploadService.uploadFile(file, folder);

      if (mode === 'multi') {
        const newUrls = [...imageUrls, result.publicUrl];
        setImageUrls(newUrls);
        onChange?.(newUrls.length > 0 ? JSON.stringify(newUrls) : '');
      } else {
        setFileUrl(result.publicUrl);
        onChange?.(result.publicUrl);
      }
      message.success('上传成功');
    } catch (error) {
      message.error('上传失败');
      console.error('Upload error:', error);
    } finally {
      setUploading(false);
    }
  };

  // 删除图片（多图模式）
  const handleRemoveMulti = (index: number) => {
    const newUrls = imageUrls.filter((_, i) => i !== index);
    setImageUrls(newUrls);
    onChange?.(newUrls.length > 0 ? JSON.stringify(newUrls) : '');
    message.success('已删除');
  };

  // 删除图片（单图模式）
  const handleRemoveSingle = () => {
    setFileUrl('');
    onChange?.('');
    message.success('已删除');
  };

  // 更新输入框（多图模式）
  const handleInputChange = (index: number, url: string) => {
    const newUrls = [...imageUrls];
    newUrls[index] = url;
    setImageUrls(newUrls);
    onChange?.(newUrls.length > 0 ? JSON.stringify(newUrls) : '');
  };

  // 添加输入框（多图模式）
  const handleAddInput = () => {
    if (imageUrls.length >= maxCount) {
      message.error(`最多只能上传 ${maxCount} 张图片`);
      return;
    }
    const newUrls = [...imageUrls, ''];
    setImageUrls(newUrls);
    onChange?.(newUrls.length > 0 ? JSON.stringify(newUrls) : '');
  };

  // 更新输入框（单图模式）
  const handleSingleInputChange = (url: string) => {
    setFileUrl(url);
    onChange?.(url);
  };

  // 渲染上传区域
  const renderUploadArea = () => (
    <Upload.Dragger
      accept={accept}
      showUploadList={false}
      beforeUpload={handleBeforeUpload}
      customRequest={({ file }) => handleUpload(file as File)}
      disabled={disabled || uploading}
      style={{ padding: 24 }}
    >
      <p className="ant-upload-drag-icon">
        {uploading ? <InboxOutlined spin /> : <UploadOutlined />}
      </p>
      <p className="ant-upload-text">点击或拖拽文件到此区域上传</p>
      <p className="ant-upload-hint">
        支持单个文件，大小不超过 {Math.round(maxFileSize / 1024 / 1024)}MB
        {mode === 'multi' && maxCount > 1 && `，最多 ${maxCount} 张图片（已上传 ${imageUrls.filter(u => u).length} 张）`}
      </p>
    </Upload.Dragger>
  );

  // 单图模式
  if (mode === 'single') {
    // 显示预览
    if (fileUrl && showPreview && accept.startsWith('image')) {
      return (
        <Space orientation="vertical" size={12} style={{ width: '100%' }} className={className}>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            <Image
              src={fileUrl}
              alt="预览"
              style={{
                maxWidth: '100%',
                maxHeight: 200,
                objectFit: 'contain',
                borderRadius: 8,
                border: '1px solid var(--ant-color-border)',
              }}
              fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
            />
            <Button
              type="text"
              danger
              size="small"
              icon={<DeleteOutlined />}
              onClick={handleRemoveSingle}
              disabled={disabled}
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                background: 'rgba(255, 255, 255, 0.9)',
              }}
            />
          </div>
          <Input value={fileUrl} readOnly />
        </Space>
      );
    }

    // 输入框 + 上传按钮
    return (
      <Space.Compact style={{ width: '100%' }} className={className}>
        <Input
          value={fileUrl}
          onChange={(e) => handleSingleInputChange(e.target.value)}
          placeholder="可手动输入或上传后自动回填"
          disabled={disabled}
        />
        <input
          ref={fileInputRef}
          type="file"
          accept={accept}
          style={{ display: 'none' }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) handleUpload(file);
            e.target.value = '';
          }}
          disabled={disabled || uploading}
        />
        <Button
          icon={<UploadOutlined />}
          loading={uploading}
          disabled={disabled}
          onClick={() => fileInputRef.current?.click()}
        >
          {buttonText}
        </Button>
      </Space.Compact>
    );
  }

  // 多图模式
  return (
    <Space orientation="vertical" size={16} style={{ width: '100%' }} className={className}>
      {/* 图片预览 */}
      {imageUrls.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          {imageUrls.map((url, index) => (
            <div key={index} style={{ position: 'relative' }}>
              {url ? (
                <div style={{ position: 'relative' }}>
                  <Image
                    src={url}
                    alt={`图片 ${index + 1}`}
                    style={{
                      width: 120,
                      height: 120,
                      objectFit: 'cover',
                      borderRadius: 8,
                      border: '1px solid var(--ant-color-border)',
                    }}
                    fallback="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
                  />
                  <Button
                    type="text"
                    danger
                    size="small"
                    icon={<DeleteOutlined />}
                    onClick={() => handleRemoveMulti(index)}
                    disabled={disabled}
                    style={{
                      position: 'absolute',
                      top: 4,
                      right: 4,
                      background: 'rgba(255, 255, 255, 0.9)',
                    }}
                  />
                </div>
              ) : (
                <Input
                  placeholder="输入图片 URL"
                  value={url}
                  onChange={(e) => handleInputChange(index, e.target.value)}
                  style={{ width: 200 }}
                  addonAfter={
                    <Button
                      type="text"
                      danger
                      size="small"
                      icon={<DeleteOutlined />}
                      onClick={() => handleRemoveMulti(index)}
                      disabled={disabled}
                    />
                  }
                />
              )}
            </div>
          ))}
        </div>
      )}

      {/* 上传区域 */}
      {imageUrls.length < maxCount && renderUploadArea()}

      {/* 添加 URL 按钮 */}
      {imageUrls.length < maxCount && (
        <Button
          type="dashed"
          icon={<PlusOutlined />}
          onClick={handleAddInput}
          disabled={disabled}
          block
        >
          添加图片 URL
        </Button>
      )}

      {/* 隐藏输入框存储 JSON 值 */}
      <Input type="hidden" value={value} />
    </Space>
  );
}
