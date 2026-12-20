import { SetMetadata, createParamDecorator, type ExecutionContext } from '@nestjs/common';

export interface AuthUser {
  id: bigint; // internal, for queries only
  publicId: string; // API-facing
  email: string;
}

export interface AuthOrg {
  id: bigint;
  publicId: string;
}

export const PUBLIC = 'isPublic';
export const Public = () => SetMetadata(PUBLIC, true);

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): AuthUser => ctx.switchToHttp().getRequest().user,
);

export const CurrentOrg = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthOrg => ctx.switchToHttp().getRequest().org);
