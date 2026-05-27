import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminUserEntity } from '@/database/entities/admin-user.entity';
import { AuthenticatedAdmin } from './interfaces/authenticated-admin.interface';

@Injectable()
export class AuthRepository {
  constructor(
    @InjectRepository(AdminUserEntity)
    private readonly adminUserRepository: Repository<AdminUserEntity>,
  ) {}

  async findByUsername(username: string): Promise<AuthenticatedAdmin | null> {
    const adminUser = await this.adminUserRepository.findOne({
      where: { username },
      relations: {
        adminUserRoles: {
          role: {
            rolePermissions: {
              permission: true,
            },
          },
        },
      },
    });

    if (adminUser === null) {
      return null;
    }

    return this.toAuthenticatedAdmin(adminUser);
  }

  async findById(id: string): Promise<AuthenticatedAdmin | null> {
    const adminUser = await this.adminUserRepository.findOne({
      where: { id },
      relations: {
        adminUserRoles: {
          role: {
            rolePermissions: {
              permission: true,
            },
          },
        },
      },
    });

    if (adminUser === null) {
      return null;
    }

    return this.toAuthenticatedAdmin(adminUser);
  }

  /** 轻量查询：仅用于 JWT 验证（检查 tokenVersion 和 status），避免加载完整关系树 */
  async findMinimalById(id: string): Promise<{ status: number; tokenVersion: number } | null> {
    return this.adminUserRepository.findOne({
      where: { id },
      select: ['id', 'status', 'tokenVersion'],
    });
  }

  async updateProfile(id: string, nickname: string): Promise<AuthenticatedAdmin> {
    await this.adminUserRepository.update(id, { nickname });
    const admin = await this.findById(id);
    // 更新后用户一定存在（update 成功即可找到）
    return admin as AuthenticatedAdmin;
  }

  /** 记录一次登录失败，返回当前连续失败次数 */
  async recordFailedLogin(id: string): Promise<number> {
    await this.adminUserRepository
      .createQueryBuilder()
      .update()
      .set({ failedLoginAttempts: () => 'failed_login_attempts + 1' })
      .where('id = :id', { id })
      .execute();

    const admin = await this.adminUserRepository.findOne({ where: { id }, select: ['failedLoginAttempts'] });
    return admin?.failedLoginAttempts ?? 0;
  }

  /** 锁定账户至指定时间 */
  async lockAccount(id: string, lockedUntil: Date): Promise<void> {
    await this.adminUserRepository.update(id, { lockedUntil });
  }

  /** 登录成功后重置失败计数和锁定状态 */
  async resetFailedLoginAttempts(id: string): Promise<void> {
    await this.adminUserRepository.update(id, {
      failedLoginAttempts: 0,
      lockedUntil: null,
    });
  }

  private toAuthenticatedAdmin(adminUser: AdminUserEntity): AuthenticatedAdmin {
    const adminUserRoles = adminUser.adminUserRoles ?? [];
    const roles = adminUserRoles.map((item) => item.role.code);
    const permissions = adminUserRoles.flatMap((item) =>
      item.role.rolePermissions.map((permissionItem) => permissionItem.permission.code),
    );

    return {
      id: adminUser.id,
      username: adminUser.username,
      nickname: adminUser.nickname,
      passwordHash: adminUser.passwordHash,
      isSuperAdmin: adminUser.isSuperAdmin === 1,
      status: adminUser.status,
      roles,
      permissions: Array.from(new Set(permissions)),
      tokenVersion: adminUser.tokenVersion,
      failedLoginAttempts: adminUser.failedLoginAttempts,
      lockedUntil: adminUser.lockedUntil,
    };
  }
}
