import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException, NotFoundException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthRepository } from './auth.repository';
import { AdminUserRepository } from '@/modules/admin-user/admin-user.repository';
import { hashPassword } from '@/common/utils/password.util';

// 模拟依赖
const mockAuthRepository = {
  findByUsername: jest.fn(),
  findById: jest.fn(),
  recordFailedLogin: jest.fn(),
  resetFailedLoginAttempts: jest.fn(),
  lockAccount: jest.fn(),
  updateProfile: jest.fn(),
};

const mockAdminUserRepository = {
  incrementTokenVersion: jest.fn(),
  updateOwnPassword: jest.fn(),
};

const mockJwtService = {
  signAsync: jest.fn(),
  verifyAsync: jest.fn(),
};

const mockConfigService = {
  get: jest.fn(),
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: AuthRepository, useValue: mockAuthRepository },
        { provide: AdminUserRepository, useValue: mockAdminUserRepository },
        { provide: JwtService, useValue: mockJwtService },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);

    // 重置所有模拟
    jest.clearAllMocks();
  });

  it('应该被定义', () => {
    expect(service).toBeDefined();
  });

  describe('login', () => {
    const mockAdmin = {
      id: '1',
      username: 'admin',
      passwordHash: '',
      status: 1,
      isSuperAdmin: 1,
      nickname: '管理员',
      roles: ['admin'],
      permissions: ['*:*'],
      tokenVersion: 0,
      lockedUntil: null,
      failedLoginAttempts: 0,
    };

    beforeEach(async () => {
      mockAdmin.passwordHash = await hashPassword('Admin123');
    });

    it('应该为有效凭证返回 tokens', async () => {
      mockAuthRepository.findByUsername.mockResolvedValue(mockAdmin);
      mockAuthRepository.resetFailedLoginAttempts.mockResolvedValue(undefined);
      mockAdminUserRepository.incrementTokenVersion.mockResolvedValue(undefined);
      // 模拟 findByUsername 被调用两次（登录时和获取更新后的用户时）
      mockAuthRepository.findByUsername
        .mockResolvedValueOnce(mockAdmin)
        .mockResolvedValueOnce({ ...mockAdmin, tokenVersion: 1 });
      mockJwtService.signAsync
        .mockResolvedValueOnce('access-token')
        .mockResolvedValueOnce('refresh-token');
      mockConfigService.get
        .mockReturnValueOnce('refresh-secret')
        .mockReturnValueOnce('7d');

      const result = await service.login('admin', 'Admin123');

      expect(result.accessToken).toBe('access-token');
      expect(result.refreshToken).toBe('refresh-token');
      expect(result.profile.username).toBe('admin');
      expect(mockAuthRepository.resetFailedLoginAttempts).toHaveBeenCalledWith('1');
    });

    it('应该为无效凭证抛出错误', async () => {
      mockAuthRepository.findByUsername.mockResolvedValue(mockAdmin);
      mockAuthRepository.recordFailedLogin.mockResolvedValue(1);

      await expect(service.login('admin', 'wrong-password')).rejects.toThrow(UnauthorizedException);
      expect(mockAuthRepository.recordFailedLogin).toHaveBeenCalledWith('1');
    });

    it('应该在连续失败后锁定账户', async () => {
      mockAuthRepository.findByUsername.mockResolvedValue(mockAdmin);
      mockAuthRepository.recordFailedLogin.mockResolvedValue(5);
      mockAuthRepository.lockAccount.mockResolvedValue(undefined);

      await expect(service.login('admin', 'wrong-password')).rejects.toThrow('连续登录失败次数过多');
      expect(mockAuthRepository.lockAccount).toHaveBeenCalled();
    });

    it('应该拒绝不存在的用户', async () => {
      mockAuthRepository.findByUsername.mockResolvedValue(null);

      await expect(service.login('nonexistent', 'password')).rejects.toThrow(UnauthorizedException);
    });

    it('应该拒绝被锁定的账户', async () => {
      const lockedAdmin = {
        ...mockAdmin,
        lockedUntil: new Date(Date.now() + 60000), // 1 分钟后解锁
      };
      mockAuthRepository.findByUsername.mockResolvedValue(lockedAdmin);

      await expect(service.login('admin', 'Admin123')).rejects.toThrow('账户已被锁定');
    });

    it('应该拒绝已禁用的账户', async () => {
      const disabledAdmin = { ...mockAdmin, status: 0 };
      mockAuthRepository.findByUsername.mockResolvedValue(disabledAdmin);

      await expect(service.login('admin', 'Admin123')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('refreshToken', () => {
    it('应该为有效的 refresh token 返回新 tokens', async () => {
      const mockPayload = {
        sub: '1',
        username: 'admin',
        tokenVersion: 0,
      };

      mockJwtService.verifyAsync.mockResolvedValue(mockPayload);
      mockAuthRepository.findById.mockResolvedValue({
        id: '1',
        username: 'admin',
        status: 1,
        tokenVersion: 0,
        isSuperAdmin: 1,
        roles: ['admin'],
        permissions: ['*:*'],
      });
      mockJwtService.signAsync
        .mockResolvedValueOnce('new-access-token')
        .mockResolvedValueOnce('new-refresh-token');
      mockConfigService.get
        .mockReturnValueOnce('refresh-secret')
        .mockReturnValueOnce('7d');

      const result = await service.refreshToken('valid-refresh-token');

      expect(result.accessToken).toBe('new-access-token');
      expect(result.refreshToken).toBe('new-refresh-token');
    });

    it('应该拒绝已撤销的 refresh token', async () => {
      mockJwtService.verifyAsync.mockResolvedValue({
        sub: '1',
        username: 'admin',
        tokenVersion: 0,
      });
      mockAuthRepository.findById.mockResolvedValue({
        id: '1',
        tokenVersion: 1, // 版本不匹配
        status: 1,
      });

      await expect(service.refreshToken('revoked-token')).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('changePassword', () => {
    const mockAdmin = {
      id: '1',
      username: 'admin',
      passwordHash: '',
      status: 1,
    };

    beforeEach(async () => {
      mockAdmin.passwordHash = await hashPassword('OldPassword123');
    });

    it('应该成功修改密码', async () => {
      mockAuthRepository.findById.mockResolvedValue(mockAdmin);
      mockAdminUserRepository.updateOwnPassword.mockResolvedValue(undefined);
      mockAdminUserRepository.incrementTokenVersion.mockResolvedValue(undefined);
      mockAuthRepository.findById.mockResolvedValueOnce(mockAdmin).mockResolvedValueOnce({
        ...mockAdmin,
        tokenVersion: 1,
      });
      mockJwtService.signAsync
        .mockResolvedValueOnce('new-access')
        .mockResolvedValueOnce('new-refresh');
      mockConfigService.get
        .mockReturnValueOnce('secret')
        .mockReturnValueOnce('7d');

      const result = await service.changePassword('1', {
        oldPassword: 'OldPassword123',
        newPassword: 'NewPassword123',
      });

      expect(result.accessToken).toBe('new-access');
      expect(mockAdminUserRepository.updateOwnPassword).toHaveBeenCalled();
    });

    it('应该拒绝错误的旧密码', async () => {
      mockAuthRepository.findById.mockResolvedValue(mockAdmin);

      await expect(
        service.changePassword('1', {
          oldPassword: 'WrongPassword',
          newPassword: 'NewPassword123',
        })
      ).rejects.toThrow('旧密码不正确');
    });

    it('应该拒绝与旧密码相同的新密码', async () => {
      await expect(
        service.changePassword('1', {
          oldPassword: 'SamePassword123',
          newPassword: 'SamePassword123',
        })
      ).rejects.toThrow('新密码不能与旧密码相同');
    });
  });

  describe('getProfile', () => {
    it('应该返回用户资料', async () => {
      mockAuthRepository.findById.mockResolvedValue({
        id: '1',
        username: 'admin',
        nickname: '管理员',
        isSuperAdmin: 1,
        roles: ['admin'],
        permissions: ['*:*'],
      });

      const result = await service.getProfile({ sub: '1' } as any);

      expect(result.username).toBe('admin');
      expect(result.nickname).toBe('管理员');
    });

    it('应该在用户不存在时抛出错误', async () => {
      mockAuthRepository.findById.mockResolvedValue(null);

      await expect(service.getProfile({ sub: '999' } as any)).rejects.toThrow(NotFoundException);
    });
  });
});
