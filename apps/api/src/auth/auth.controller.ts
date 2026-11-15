import {
  Controller,
  Post,
  Body,
  UnauthorizedException,
  Res,
  Get,
  Req,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import type { Response, Request } from 'express';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  // 1. Registrasi Akun & Tenant Baru (Owner)
  @Post('register')
  async register(
    @Body()
    body: {
      nama_bisnis: string;
      name: string;
      email: string;
      password: string;
      no_hp?: string;
    },
    @Res({ passthrough: true }) res: Response,
  ) {
    const tokens = await this.authService.register(body);

    res.cookie('refresh_token', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return {
      message: 'Registrasi bisnis & akun berhasil',
      user: tokens.user,
      access_token: tokens.access_token,
    };
  }

  // 2. Login Standard (Email & Password)
  @Post('login')
  async login(@Body() body: any, @Res({ passthrough: true }) res: Response) {
    const user = await this.authService.validateUser(body.email, body.password);

    if (!user) {
      throw new UnauthorizedException('Email atau Kata Sandi salah');
    }

    const tokens = await this.authService.login(user);

    res.cookie('refresh_token', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return {
      message: 'Login berhasil',
      user: tokens.user,
      access_token: tokens.access_token,
    };
  }

  // 3. Login / Register via Google (Direct Token / One-Tap / Popup)
  @Post('google')
  async googleAuth(
    @Body() body: { credential?: string; token?: string; code?: string },
    @Res({ passthrough: true }) res: Response,
  ) {
    let tokens: any;

    if (body.credential || body.token) {
      tokens = await this.authService.verifyGoogleIdToken(
        body.credential || body.token!,
      );
    } else if (body.code) {
      tokens = await this.authService.exchangeGoogleCode(body.code);
    } else {
      throw new BadRequestException(
        'Kredensial atau kode otorisasi Google wajib disertakan.',
      );
    }

    res.cookie('refresh_token', tokens.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    return {
      message: 'Login Google berhasil',
      user: tokens.user,
      access_token: tokens.access_token,
    };
  }

  // 4. Inisiasi Redirect Google OAuth Consent Screen
  @Get('google')
  googleRedirect(@Res() res: Response) {
    const url = this.authService.getGoogleAuthUrl();
    return res.redirect(url);
  }

  // 5. Callback Endpoint yang dipanggil oleh Google setelah user menyetujui izin
  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string,
    @Query('error') error: string,
    @Res() res: Response,
  ) {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    if (error || !code) {
      return res.redirect(`${frontendUrl}/auth/login?error=google_cancelled`);
    }

    try {
      const tokens = await this.authService.exchangeGoogleCode(code);

      res.cookie('refresh_token', tokens.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      // Redirect ke frontend callback page dengan token untuk disimpan di browser
      const userParam = encodeURIComponent(JSON.stringify(tokens.user));
      return res.redirect(
        `${frontendUrl}/auth/callback?token=${tokens.access_token}&user=${userParam}`,
      );
    } catch (err: any) {
      const message = encodeURIComponent(err.message || 'google_auth_failed');
      return res.redirect(`${frontendUrl}/auth/login?error=${message}`);
    }
  }

  // 6. Cek Profil Pengguna yang Sedang Login
  @UseGuards(JwtAuthGuard)
  @Get('me')
  getMe(@Req() req: any) {
    return {
      user: req.user,
    };
  }

  // 7. Logout (Hapus cookie refresh token)
  @Post('logout')
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('refresh_token');
    return { message: 'Logout berhasil' };
  }
}
