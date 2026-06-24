import { ConflictException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService, type JwtSignOptions } from "@nestjs/jwt";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import { RegisterDto } from "./dto/register.dto";
import { LoginDto } from "./dto/login.dto";
import { hashToken } from "./token.util";

const ACCESS_EXPIRES_IN = (process.env.JWT_ACCESS_EXPIRES_IN ?? "15m") as JwtSignOptions["expiresIn"];
const REFRESH_EXPIRES_IN = (process.env.JWT_REFRESH_EXPIRES_IN ?? "7d") as JwtSignOptions["expiresIn"];
const REFRESH_EXPIRES_MS = 7 * 24 * 60 * 60 * 1000;

interface SessionMeta {
  ipAddress?: string;
  userAgent?: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  private signAccessToken(userId: string) {
    return this.jwtService.sign(
      { sub: userId },
      { secret: process.env.JWT_ACCESS_SECRET ?? "dev-access-secret", expiresIn: ACCESS_EXPIRES_IN },
    );
  }

  private signRefreshToken(userId: string) {
    return this.jwtService.sign(
      { sub: userId },
      { secret: process.env.JWT_REFRESH_SECRET ?? "dev-refresh-secret", expiresIn: REFRESH_EXPIRES_IN },
    );
  }

  private async issueTokens(userId: string, meta: SessionMeta) {
    const accessToken = this.signAccessToken(userId);
    const refreshToken = this.signRefreshToken(userId);

    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash: hashToken(refreshToken),
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
        expiresAt: new Date(Date.now() + REFRESH_EXPIRES_MS),
      },
    });

    return { accessToken, refreshToken };
  }

  async register(dto: RegisterDto, meta: SessionMeta) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) throw new ConflictException("อีเมลนี้ถูกใช้งานแล้ว");

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: { email: dto.email, passwordHash, fullName: dto.fullName, phone: dto.phone },
    });

    const tokens = await this.issueTokens(user.id, meta);
    await this.recordLogin(user.id, meta);
    return { user: this.toPublicUser(user), ...tokens };
  }

  async login(dto: LoginDto, meta: SessionMeta) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user) throw new UnauthorizedException("อีเมลหรือรหัสผ่านไม่ถูกต้อง");

    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) throw new UnauthorizedException("อีเมลหรือรหัสผ่านไม่ถูกต้อง");

    const tokens = await this.issueTokens(user.id, meta);
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    await this.recordLogin(user.id, meta);
    return { user: this.toPublicUser(user), ...tokens };
  }

  async refresh(refreshToken: string) {
    let payload: { sub: string };
    try {
      payload = this.jwtService.verify(refreshToken, {
        secret: process.env.JWT_REFRESH_SECRET ?? "dev-refresh-secret",
      });
    } catch {
      throw new UnauthorizedException("refresh token ไม่ถูกต้องหรือหมดอายุ");
    }

    const tokenHash = hashToken(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException("refresh token ไม่ถูกต้องหรือหมดอายุ");
    }

    // Rotate: revoke the used refresh token and issue a brand new pair.
    await this.prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
    return this.issueTokens(payload.sub, { ipAddress: stored.ipAddress ?? undefined, userAgent: stored.userAgent ?? undefined });
  }

  async logout(userId: string, refreshToken: string) {
    const tokenHash = hashToken(refreshToken);
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });

    const session = await this.prisma.loginLog.findFirst({
      where: { userId, logoutAt: null },
      orderBy: { loginAt: "desc" },
    });
    if (session) {
      await this.prisma.loginLog.update({ where: { id: session.id }, data: { logoutAt: new Date() } });
    }
    return { success: true };
  }

  private async recordLogin(userId: string, meta: SessionMeta) {
    await this.prisma.loginLog.create({
      data: { userId, ipAddress: meta.ipAddress, userAgent: meta.userAgent },
    });
  }

  private toPublicUser(user: { id: string; email: string; fullName: string; phone: string | null; role: string }) {
    return { id: user.id, email: user.email, fullName: user.fullName, phone: user.phone, role: user.role };
  }
}
