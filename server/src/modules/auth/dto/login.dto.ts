import { IsBoolean, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @MinLength(3)
  @MaxLength(50)
  username!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(50)
  password!: string;

  @IsOptional()
  @IsBoolean()
  /** 是否同时登出其他设备 */
  kickOthers?: boolean;
}
