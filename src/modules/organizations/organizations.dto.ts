import { IsEmail, IsIn, IsString, MinLength } from 'class-validator';

export class CreateOrgDto {
  @IsString() @MinLength(1) name: string;
}

export class AddMemberDto {
  @IsEmail() email: string;
  @IsIn(['admin', 'member']) role: 'admin' | 'member';
}

export class SetPlanDto {
  @IsIn(['free', 'pro']) plan: 'free' | 'pro';
}
