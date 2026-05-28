import { Body, Controller, Get, Patch, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Throttle } from '@nestjs/throttler';
import { type Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from '@/common/dto/change-password.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAuthGuard } from '@/common/guards/jwt-auth.guard';
import { AuthenticatedRequest } from '@/common/types/authenticated-request.type';
import { AUTH_COOKIE_CONFIG } from './auth-cookie.config';

@Controller('auth')
export class AuthController {
  private readonly cookieConfig: ReturnType<typeof AUTH_COOKIE_CONFIG>;

  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {
    const isProduction = configService.get<string>('server.nodeEnv') === 'production';
    this.cookieConfig = AUTH_COOKIE_CONFIG(isProduction);
  }

  @Throttle({ default: { ttl: 60000, limit: 5 } })
  @Post('login')
  async login(
    @Body() dto: LoginDto,
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.authService.login(dto.username, dto.password);
    this.setAuthCookies(response, result.accessToken, result.refreshToken, request);
    return result;
  }

  @Post('refresh')
  async refresh(
    @Body() dto: RefreshTokenDto,
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    // Try body refreshToken first, then cookie
    const token = dto.refreshToken || request.cookies?.refresh_token;
    const result = await this.authService.refreshToken(token);
    this.setAuthCookies(response, result.accessToken, result.refreshToken, request);
    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout')
  async logout(
    @Res({ passthrough: true }) response: Response,
  ) {
    // 仅清除当前设备的 httpOnly Cookie，不影响其他设备
    this.clearAuthCookies(response);
    return { success: true, message: '已退出登录' };
  }

  @UseGuards(JwtAuthGuard)
  @Post('logout-all')
  async logoutAll(
    @Req() request: AuthenticatedRequest,
    @Res({ passthrough: true }) response: Response,
  ) {
    // 递增 tokenVersion 使所有设备的 JWT 失效
    await this.authService.logoutAll(request.user.userId);
    this.clearAuthCookies(response);
    return { success: true, message: '已登出所有设备' };
  }

  @UseGuards(JwtAuthGuard)
  @Get('profile')
  getProfile(@Req() request: AuthenticatedRequest) {
    return this.authService.getProfile({
      sub: request.user.userId,
      username: request.user.username,
      isSuperAdmin: request.user.isSuperAdmin,
      roles: request.user.roles,
      permissions: request.user.permissions,
      tokenVersion: request.user.tokenVersion,
    });
  }

  @UseGuards(JwtAuthGuard)
  @Patch('profile')
  updateProfile(
    @Req() request: AuthenticatedRequest,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.authService.updateProfile(request.user.userId, dto.nickname ?? '');
  }

  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  async changePassword(
    @Req() request: AuthenticatedRequest,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    // 改密码后：递增 tokenVersion（踢掉其他设备），为当前设备签发新 token
    const result = await this.authService.changePassword(request.user.userId, dto);
    this.setAuthCookies(response, result.accessToken, result.refreshToken, request);
    return { success: true, message: '密码修改成功' };
  }

  /** 根据实际请求协议判断是否使用 secure cookie */
  private isSecureRequest(request: AuthenticatedRequest): boolean {
    if (request.secure) return true;
    const proto = request.headers['x-forwarded-proto'];
    return proto === 'https';
  }

  private setAuthCookies(
    response: Response,
    accessToken: string,
    refreshToken: string,
    request: AuthenticatedRequest,
  ) {
    const secure = this.isSecureRequest(request);
    response.cookie('access_token', accessToken, { ...this.cookieConfig.access, secure });
    response.cookie('refresh_token', refreshToken, { ...this.cookieConfig.refresh, secure });
  }

  private clearAuthCookies(response: Response) {
    response.clearCookie('access_token', this.cookieConfig.access);
    response.clearCookie('refresh_token', this.cookieConfig.refresh);
  }
}
