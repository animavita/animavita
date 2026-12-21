import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { AuthService } from '../auth/auth.service';
import { AccessTokenStrategy } from '../auth/strategies/accessToken.strategy';
import { RefreshTokenStrategy } from '../auth/strategies/refreshToken.strategy';
import { UserModule } from './user.module';
import { StorageModule } from './storage.module';
import { AuthController } from '../infra/controllers/auth.controller';
import SignIn from '../core/application/usecases/common/sign-in/sign-in';
import SignUp from '../core/application/usecases/common/sign-up/sign-up';
import { PASSWORD_HASHER } from '../core/domain/services/hasher.service';
import { Argon2Hasher } from '../auth/argon2-password-hasher';
import { TOKEN_SERVICE } from '../core/application/services/token.service';
import { NestJwtTokenService } from '../auth/nest-jwt-token-service';
import CompleteSignUp from '../core/application/usecases/common/complete-sign-up/complete-sign-up';
import DeleteAccount from '../core/application/usecases/common/delete-account/delete-account';
import GetCurrentUserInfo from '../core/application/usecases/common/get-current-user-info/get-current-user-info';
import { PhoneNumberController } from '../infra/controllers/phone-number.controller';

@Module({
  imports: [JwtModule.register({}), UserModule, StorageModule],
  controllers: [AuthController, PhoneNumberController],
  providers: [
    AuthService,
    AccessTokenStrategy,
    RefreshTokenStrategy,
    {
      provide: PASSWORD_HASHER,
      useClass: Argon2Hasher,
    },
    {
      provide: TOKEN_SERVICE,
      useClass: NestJwtTokenService,
    },
    SignIn,
    SignUp,
    GetCurrentUserInfo,
    CompleteSignUp,
    DeleteAccount,
  ],
})
export class AuthModule {}
