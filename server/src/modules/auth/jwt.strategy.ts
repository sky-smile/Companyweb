import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { type Request } from 'express';
import { AuthRepository } from './auth.repository';
import { JwtPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly authRepository: AuthRepository,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        // Try httpOnly cookie first (production same-origin), fallback to Bearer header (dev cross-origin)
        (request: Request) => request.cookies?.access_token ?? null,
        ExtractJwt.fromAuthHeaderAsBearerToken(),
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('jwt.accessSecret'),
    });
  }

  async validate(payload: JwtPayload) {
    // 轻量验证：仅检查 tokenVersion 和 status，权限从 JWT payload 读取
    // 避免每次请求都加载完整的 admin→roles→permissions 关系树
    const admin = await this.authRepository.findMinimalById(payload.sub);

    if (admin === null || admin.status !== 1) {
      throw new UnauthorizedException('用户不存在或已被禁用');
    }

    // Token 版本不匹配 — 用户已登出或修改密码
    if (admin.tokenVersion !== payload.tokenVersion) {
      throw new UnauthorizedException('Token 已被撤销，请重新登录');
    }

    return {
      userId: payload.sub,
      username: payload.username,
      isSuperAdmin: payload.isSuperAdmin,
      roles: payload.roles,
      permissions: payload.permissions,
      tokenVersion: payload.tokenVersion,
    };
  }
}
