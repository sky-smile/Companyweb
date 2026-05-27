import { IsString, MaxLength, MinLength } from 'class-validator';

export class ChangeOwnPasswordDto {
  @IsString()
  @MinLength(10)
  @MaxLength(50)
  oldPassword!: string;

  @IsString()
  @MinLength(10)
  @MaxLength(50)
  newPassword!: string;
}
