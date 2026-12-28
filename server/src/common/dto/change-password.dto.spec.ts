import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { ChangePasswordDto } from './change-password.dto';

async function validatePayload(payload: Record<string, unknown>) {
  return validate(plainToInstance(ChangePasswordDto, payload));
}

describe('ChangePasswordDto', () => {
  it('允许使用少于 10 位的默认旧密码', async () => {
    const errors = await validatePayload({
      oldPassword: 'Admin123',
      newPassword: 'NewSecure123',
    });

    expect(errors).toHaveLength(0);
  });

  it('拒绝空旧密码', async () => {
    const errors = await validatePayload({
      oldPassword: '',
      newPassword: 'NewSecure123',
    });

    expect(errors.some((error) => error.property === 'oldPassword')).toBe(true);
  });

  it('拒绝不符合复杂度要求的新密码', async () => {
    const errors = await validatePayload({
      oldPassword: 'Admin123',
      newPassword: 'weakpass',
    });

    expect(errors.some((error) => error.property === 'newPassword')).toBe(true);
  });
});
