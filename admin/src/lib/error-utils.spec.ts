import { describe, it, expect } from 'vitest';
import { getErrorMessage, isFormValidationError } from './error-utils';

describe('error-utils', () => {
  describe('getErrorMessage', () => {
    it('应该返回 Error 的 message', () => {
      const error = new Error('测试错误');
      expect(getErrorMessage(error)).toBe('测试错误');
    });

    it('应该返回 AxiosError 的 response message', () => {
      const error = {
        isAxiosError: true,
        response: {
          data: { message: '服务器错误' },
        },
        message: 'Network Error',
      };
      expect(getErrorMessage(error)).toBe('服务器错误');
    });

    it('应该在没有 response message 时返回 AxiosError 的 message', () => {
      const error = {
        isAxiosError: true,
        response: undefined,
        message: 'Network Error',
      };
      expect(getErrorMessage(error)).toBe('Network Error');
    });

    it('应该为未知错误返回默认回退消息', () => {
      expect(getErrorMessage(null)).toBe('操作失败');
      expect(getErrorMessage(undefined)).toBe('操作失败');
      expect(getErrorMessage('string error')).toBe('操作失败');
    });

    it('应该接受自定义回退消息', () => {
      expect(getErrorMessage(null, '自定义错误')).toBe('自定义错误');
    });
  });

  describe('isFormValidationError', () => {
    it('应该识别表单验证错误', () => {
      const error = {
        errorFields: [{ name: ['username'], errors: ['必填'] }],
      };
      expect(isFormValidationError(error)).toBe(true);
    });

    it('应该拒绝非表单验证错误', () => {
      expect(isFormValidationError(new Error('test'))).toBe(false);
      expect(isFormValidationError(null)).toBe(false);
      expect(isFormValidationError(undefined)).toBe(false);
      expect(isFormValidationError('string')).toBe(false);
    });
  });
});
