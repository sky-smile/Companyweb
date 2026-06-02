import { Spin } from 'antd';

interface LoadingSpinnerProps {
  /** 最小高度，默认 400 */
  minHeight?: number;
}

/**
 * 通用加载中动画组件
 */
export function LoadingSpinner({ minHeight = 400 }: LoadingSpinnerProps) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        minHeight,
      }}
    >
      <Spin size="large" />
    </div>
  );
}
