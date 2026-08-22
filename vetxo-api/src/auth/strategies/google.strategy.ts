import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, StrategyOptions } from 'passport-google-oauth20';
import { AuthService } from '../auth.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(private authService: AuthService) {
    super({
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: process.env.GOOGLE_CALLBACK_URL,
      scope: ['email', 'profile'],
    } as StrategyOptions);
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: {
      id: string;
      emails?: Array<{ value: string; verified: boolean }>;
      name?: { givenName?: string; familyName?: string };
      photos?: Array<{ value: string }>;
    },
  ) {
    const { id, emails, name, photos } = profile;

    if (!emails?.length) {
      throw new UnauthorizedException('No email found in Google profile');
    }

    const email = emails[0].value;
    const googleId = id;
    const nombre = name?.givenName || email.split('@')[0];
    const apellido = name?.familyName || '';
    const avatar = photos?.length ? photos[0].value : undefined;

    const result = await this.authService.findOrCreateGoogleUser({
      googleId,
      email,
      nombre,
      apellido,
      avatar,
    });

    return result;
  }
}
