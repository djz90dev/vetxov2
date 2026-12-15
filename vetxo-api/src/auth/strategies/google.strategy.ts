import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, StrategyOptions } from 'passport-google-oauth20';
import { AuthService } from '../auth.service';

const clientID = process.env.GOOGLE_CLIENT_ID;
const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
const callbackURL = process.env.GOOGLE_CALLBACK_URL;

// La estrategia de Google solo puede construirse si hay credenciales configuradas.
// Sin esto, `passport-oauth2` lanza "OAuth2Strategy requires a clientID option"
// durante la instanciación de dependencias y aborta todo el arranque de la app.
const isGoogleEnabled = Boolean(clientID && clientSecret);

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  private readonly logger = new Logger(GoogleStrategy.name);

  constructor(private authService: AuthService) {
    super({
      clientID: clientID || 'google-oauth-not-configured',
      clientSecret: clientSecret || 'google-oauth-not-configured',
      callbackURL: callbackURL || 'http://localhost:3001/api/auth/google/callback',
      scope: ['email', 'profile'],
    } as StrategyOptions);

    if (!isGoogleEnabled) {
      this.logger.warn(
        'Google OAuth no está configurado (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET). ' +
          'Las rutas /api/auth/google devolverán 503. Define las variables en .env para habilitarlo.',
      );
    }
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
    if (!isGoogleEnabled) {
      throw new UnauthorizedException('Google OAuth no está configurado en el servidor');
    }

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
