import { ExecutionContext, Injectable } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";

/** Attaches `request.user` when a valid bearer token is present, but never blocks the request — used for guest-checkout endpoints. */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard("jwt") {
  handleRequest(_err: unknown, user: unknown) {
    return user ?? null;
  }

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    if (!request.headers.authorization) return true;
    return super.canActivate(context) as Promise<boolean>;
  }
}
