import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  // 1. Validasi kredensial (Email & Password)
  async validateUser(email: string, pass: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: { tenant: true },
    });

    if (user && user.password && (await bcrypt.compare(pass, user.password))) {
      // Pastikan akun berstatus ACTIVE
      if (user.status !== 'ACTIVE') {
        return null;
      }
      // Cek jika tenant dibekukan (kecuali SUPER_ADMIN)
      if (
        user.role !== Role.SUPER_ADMIN &&
        user.tenant?.status_langganan === 'SUSPENDED'
      ) {
        throw new UnauthorizedException('SUSPENDED_TENANT');
      }

      const { password, ...result } = user;
      return result;
    }
    return null;
  }

  // 2. Generate Tokens (Access & Refresh) dengan RBAC
  async login(user: any) {
    const payload = {
      email: user.email,
      sub: user.id,
      role: user.role,
      tenantId: user.tenantId,
    };

    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, {
      secret: process.env.JWT_REFRESH_SECRET || 'refresh-secret-cahyodev',
      expiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || '7d') as any,
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: user.tenantId,
        avatar: user.avatar,
      },
      access_token: accessToken,
      refreshToken,
    };
  }

  // 3. Registrasi Tenant & Owner Baru (Credentials)
  async register(data: {
    nama_bisnis: string;
    name: string;
    email: string;
    password: string;
    no_hp?: string;
  }) {
    if (!data.email || !data.password || !data.nama_bisnis || !data.name) {
      throw new BadRequestException('Semua field wajib diisi lengkap.');
    }

    const existingUser = await this.prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new BadRequestException(
        'Email sudah terdaftar. Silakan gunakan email lain atau masuk.',
      );
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const baseSlug = (data.nama_bisnis || 'outlet')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const slug = `${baseSlug}-${Math.random().toString(36).substring(2, 6)}`;

    // Buat Tenant Baru & Akun Owner
    const tenant = await this.prisma.tenant.create({
      data: {
        nama_bisnis: data.nama_bisnis,
        slug,
        no_hp: data.no_hp,
        status_langganan: 'ACTIVE',
        pajak_persen: 11,
        lebar_printer: 58,
        footer_struk: 'Terima kasih atas kunjungan Anda!',
      },
    });

    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        name: data.name,
        password: hashedPassword,
        role: Role.OWNER,
        tenantId: tenant.id,
        no_hp: data.no_hp,
        status: 'ACTIVE',
      },
    });

    return this.login(user);
  }

  // 4. URL OAuth Consent Screen Google
  getGoogleAuthUrl(): string {
    const clientId = process.env.GOOGLE_CLIENT_ID || '';
    const redirectUri =
      process.env.GOOGLE_CALLBACK_URL ||
      'http://localhost:3001/auth/google/callback';
    const scope = encodeURIComponent('openid email profile');
    return `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${encodeURIComponent(
      redirectUri,
    )}&response_type=code&scope=${scope}&access_type=offline&prompt=consent`;
  }

  // 5. Verifikasi Token Google / Exchange Code ke Akun NusaKasir
  async handleGoogleLogin(googleUser: {
    email: string;
    name?: string;
    sub: string;
    picture?: string;
  }) {
    if (!googleUser.email) {
      throw new BadRequestException(
        'Informasi email dari akun Google tidak ditemukan.',
      );
    }

    // A. Cari user berdasarkan googleId atau email
    let user = await this.prisma.user.findFirst({
      where: {
        OR: [{ googleId: googleUser.sub }, { email: googleUser.email }],
      },
      include: { tenant: true },
    });

    // B. Jika user sudah ada tetapi belum memiliki googleId, tautkan
    if (user) {
      if (!user.googleId || !user.avatar) {
        user = await this.prisma.user.update({
          where: { id: user.id },
          data: {
            googleId: googleUser.sub,
            avatar: googleUser.picture || user.avatar,
          },
          include: { tenant: true },
        });
      }

      if (user.status !== 'ACTIVE') {
        throw new UnauthorizedException(
          'Akun Anda dinonaktifkan. Hubungi admin.',
        );
      }

      if (
        user.role !== Role.SUPER_ADMIN &&
        user.tenant?.status_langganan === 'SUSPENDED'
      ) {
        throw new UnauthorizedException('SUSPENDED_TENANT');
      }

      return this.login(user);
    }

    // C. Jika user belum ada sama sekali -> Auto-Register Tenant Baru & User bertindak sebagai OWNER
    const tenantName = googleUser.name
      ? `Outlet ${googleUser.name}`
      : 'Outlet Baru';
    const tenant = await this.prisma.tenant.create({
      data: {
        nama_bisnis: tenantName,
        status_langganan: 'ACTIVE',
        pajak_persen: 11,
        lebar_printer: 58,
        footer_struk: 'Terima kasih atas kunjungan Anda!',
      },
    });

    const newUser = await this.prisma.user.create({
      data: {
        email: googleUser.email,
        name: googleUser.name || 'Pengguna Google',
        googleId: googleUser.sub,
        avatar: googleUser.picture,
        role: Role.OWNER,
        tenantId: tenant.id,
        status: 'ACTIVE',
      },
    });

    return this.login(newUser);
  }

  // 6. Verifikasi Google ID Token (dari Google One-Tap / Credential Response)
  async verifyGoogleIdToken(idToken: string) {
    try {
      const res = await fetch(
        `https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`,
      );
      if (!res.ok) {
        throw new BadRequestException(
          'ID Token Google tidak valid atau telah kedaluwarsa.',
        );
      }
      const data = await res.json();
      return this.handleGoogleLogin({
        email: data.email,
        name: data.name,
        sub: data.sub,
        picture: data.picture,
      });
    } catch (err: any) {
      throw new BadRequestException(
        err.message || 'Gagal memverifikasi token Google.',
      );
    }
  }

  // 7. Exchange Authorization Code ke Google User Info (Redirect Flow)
  async exchangeGoogleCode(code: string) {
    const clientId = process.env.GOOGLE_CLIENT_ID || '';
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
    const redirectUri =
      process.env.GOOGLE_CALLBACK_URL ||
      'http://localhost:3001/auth/google/callback';

    if (!clientId || !clientSecret) {
      throw new BadRequestException(
        'GOOGLE_CLIENT_ID atau GOOGLE_CLIENT_SECRET belum dikonfigurasi di file .env backend.',
      );
    }

    try {
      // Step A: Tukar code dengan access_token Google
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });

      const tokenData = await tokenRes.json();
      if (!tokenRes.ok || !tokenData.access_token) {
        throw new BadRequestException(
          tokenData.error_description || 'Gagal menukar kode Google.',
        );
      }

      // Step B: Ambil profil user dari Google UserInfo API
      const userRes = await fetch(
        'https://www.googleapis.com/oauth2/v3/userinfo',
        {
          headers: { Authorization: `Bearer ${tokenData.access_token}` },
        },
      );

      const userData = await userRes.json();
      if (!userRes.ok || !userData.email) {
        throw new BadRequestException(
          'Gagal mengambil data profil Google pengguna.',
        );
      }

      return this.handleGoogleLogin({
        email: userData.email,
        name: userData.name,
        sub: userData.sub,
        picture: userData.picture,
      });
    } catch (err: any) {
      throw new BadRequestException(
        err.message || 'Proses otentikasi Google gagal.',
      );
    }
  }
}
