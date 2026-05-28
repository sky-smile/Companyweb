import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Logger } from '@nestjs/common';
import { AdminUserRepository } from '@/modules/admin-user/admin-user.repository';
import { verifyPassword } from '@/common/utils/password.util';
import { AuthRepository } from './auth.repository';
import { ChangePasswordDto } from '@/common/dto/change-password.dto';
import { AuthenticatedAdmin } from './interfaces/authenticated-admin.interface';
import { AuthProfile } from './interfaces/auth-profile.interface';
import { JwtPayload } from './interfaces/jwt-payload.interface';
import { TokenPair } from './interfaces/token-pair.interface';

/** 连续失败多少次后锁定账户 */
const MAX_FAILED_ATTEMPTS = 5;
/** 锁定时长（毫秒），15 分钟 */
const LOCKOUT_DURATION_MS = 15 * 60 * 1000;

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly authRepository: AuthRepository,
    private readonly adminUserRepository: AdminUserRepository,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(username: string, password: string, kickOthers?: boolean) {
    const admin = await this.authRepository.findByUsername(username);

    if (admin === null || admin.status !== 1) {
      throw new UnauthorizedException('用户名或密码错误');
    }

    // 检查账户是否被锁定
    if (admin.lockedUntil && admin.lockedUntil.getTime() > Date.now()) {
      const remainingMin = Math.ceil((admin.lockedUntil.getTime() - Date.now()) / 60000);
      throw new UnauthorizedException(`账户已被锁定，请 ${remainingMin} 分钟后重试`);
    }

    const passwordMatched = await verifyPassword(password, admin.passwordHash);

    if (!passwordMatched) {
      // 记录失败次数
      const attempts = await this.authRepository.recordFailedLogin(admin.id);

      // 超过阈值则锁定账户
      if (attempts >= MAX_FAILED_ATTEMPTS) {
        const lockedUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
        await this.authRepository.lockAccount(admin.id, lockedUntil);
        this.logger.warn(`账户 ${username} 因连续 ${attempts} 次登录失败被锁定至 ${lockedUntil.toISOString()}`);
        throw new UnauthorizedException(`连续登录失败次数过多，账户已被锁定 15 分钟`);
      }

      throw new UnauthorizedException('用户名或密码错误');
    }

    // 登录成功，重置失败计数
    await this.authRepository.resetFailedLoginAttempts(admin.id);

    // 可选：踢掉其他设备
    if (kickOthers) {
      await this.adminUserRepository.incrementTokenVersion(admin.id);
      // 重新加载以获取最新的 tokenVersion
      const updatedAdmin = await this.authRepository.findByUsername(username);
      const tokens = await this.generateTokens(updatedAdmin!);
      return { ...tokens, profile: this.toProfile(updatedAdmin!) };
    }

    const tokens = await this.generateTokens(admin);

    return {
      ...tokens,
      profile: this.toProfile(admin),
    };
  }

  async refreshToken(refreshToken: string): Promise<TokenPair> {
    const payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
      secret: this.configService.get<string>('jwt.refreshSecret'),
    });

    const admin = await this.authRepository.findById(payload.sub);

    if (admin === null || admin.status !== 1) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (admin.tokenVersion !== payload.tokenVersion) {
      throw new UnauthorizedException('Refresh token has been revoked');
    }

    return this.generateTokens(admin);
  }

  async updateProfile(userId: string, nickname: string): Promise<AuthProfile> {
    const admin = await this.authRepository.updateProfile(userId, nickname);
    return this.toProfile(admin);
  }

  async getProfile(user: JwtPayload): Promise<AuthProfile> {
    const admin = await this.authRepository.findById(user.sub);

    if (admin === null) {
      throw new NotFoundException('Admin user not found');
    }

    return this.toProfile(admin);
  }

  async logout(userId: string) {
    // 仅返回成功，由 controller 清除 cookie，不递增 tokenVersion
    return { success: true, message: '已退出登录' };
  }

  async logoutAll(userId: string) {
    // 递增 tokenVersion，使所有设备的 JWT 失效
    await this.adminUserRepository.incrementTokenVersion(userId);
    return { success: true, message: '已登出所有设备' };
  }

  async changePassword(userId: string, dto: ChangePasswordDto): Promise<TokenPair> {
    if (dto.oldPassword === dto.newPassword) {
      throw new UnauthorizedException('新密码不能与旧密码相同');
    }

    const admin = await this.authRepository.findById(userId);

    if (admin === null) {
      throw new NotFoundException('管理员用户不存在');
    }

    const passwordMatched = await verifyPassword(dto.oldPassword, admin.passwordHash);

    if (!passwordMatched) {
      throw new UnauthorizedException('旧密码不正确');
    }

    await this.adminUserRepository.updateOwnPassword(userId, dto.oldPassword, dto.newPassword);

    // 递增 tokenVersion 踢掉其他设备，为当前设备签发新 token
    await this.adminUserRepository.incrementTokenVersion(userId);
    const updatedAdmin = await this.authRepository.findById(userId);
    return this.generateTokens(updatedAdmin!);
  }

  private async generateTokens(admin: AuthenticatedAdmin): Promise<TokenPair> {
    const payload: JwtPayload = {
      sub: admin.id,
      username: admin.username,
      isSuperAdmin: admin.isSuperAdmin,
      roles: admin.roles,
      permissions: admin.permissions,
      tokenVersion: admin.tokenVersion,
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      refreshToken: await this.jwtService.signAsync(payload, {
        secret: this.configService.get<string>('jwt.refreshSecret'),
        expiresIn: this.configService.get<string>('jwt.refreshExpiresIn', '7d'),
      }),
    };
  }

  private toProfile(admin: AuthenticatedAdmin): AuthProfile {
    return {
      id: admin.id,
      username: admin.username,
      nickname: admin.nickname,
      isSuperAdmin: admin.isSuperAdmin,
      roles: admin.roles,
      permissions: admin.permissions,
    };
  }
}
