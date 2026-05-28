export interface LoginPayload {
  username: string;
  password: string;
  /** 是否同时登出其他设备 */
  kickOthers?: boolean;
}

export interface AuthProfile {
  id: string;
  username: string;
  nickname: string;
  isSuperAdmin: boolean;
  roles: string[];
  permissions: string[];
}

export interface LoginResponse {
  /** @deprecated token 由 httpOnly Cookie 管理，前端不再使用此字段 */
  accessToken: string;
  /** @deprecated token 由 httpOnly Cookie 管理，前端不再使用此字段 */
  refreshToken: string;
  profile: AuthProfile;
}
