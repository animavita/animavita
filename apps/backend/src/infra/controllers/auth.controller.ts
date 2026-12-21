import {
  Body,
  ClassSerializerInterceptor,
  Controller,
  Get,
  Headers,
  Post,
  UnprocessableEntityException,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  Coordinates,
  DeleteAccountRequest,
  SignInRequest,
} from '@animavita/types';
import { AuthService } from '../../auth/auth.service';
import SignUp, {
  Input as SignUpInput,
} from '../../core/application/usecases/common/sign-up/sign-up';
import { JwtPayload } from '../../auth/strategies/accessToken.strategy';
import { RefreshPayload } from '../../auth/strategies/refreshToken.strategy';
import { User } from '../../decorators/user.decorator';
import { AccessTokenGuard } from '../../guards/accessToken.guard';
import { RefreshTokenGuard } from '../../guards/refreshToken.guard';
import SignIn from '../../core/application/usecases/common/sign-in/sign-in';
import CompleteSignUp from '../../core/application/usecases/common/complete-sign-up/complete-sign-up';
import GetCurrentUserInfo from '../../core/application/usecases/common/get-current-user-info/get-current-user-info';
import DeleteAccount from '../../core/application/usecases/common/delete-account/delete-account';

@Controller('api/v1/auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly signUpUsecase: SignUp,
    private readonly signIn: SignIn,
    private readonly getCurrentUserInfo: GetCurrentUserInfo,
    private readonly completeSignUp: CompleteSignUp,
    private readonly deleteAccount: DeleteAccount,
  ) {}

  @Post('signUp')
  async signUp(@Body() user: SignUpInput) {
    await this.signUpUsecase.execute(user);
    return await this.signIn.execute({
      email: user.email,
      password: user.password,
    });
  }

  @Get('me')
  @UseGuards(AccessTokenGuard)
  async me(@User() { sub }: JwtPayload) {
    return await this.getCurrentUserInfo.execute(sub);
  }

  @Post('completeSignUp')
  @UseGuards(AccessTokenGuard)
  async completeRegister(
    @Body() data: { location?: Coordinates; role?: string },
    @User() { sub }: JwtPayload,
  ) {
    return await this.completeSignUp.execute(sub, {
      location: data.location,
      role: data.role,
    });
  }

  @Post('deleteAccount')
  @UseGuards(AccessTokenGuard)
  async deleteMyAccount(
    @Body() { password }: DeleteAccountRequest,
    @User() { sub }: JwtPayload,
  ) {
    await this.deleteAccount.execute({ userId: sub, password });
  }

  @UseInterceptors(ClassSerializerInterceptor)
  @Post('signIn')
  async logIn(@Body() user: SignInRequest) {
    return await this.signIn.execute({
      email: user.email,
      password: user.password,
    });
  }

  @UseGuards(AccessTokenGuard)
  @Get('logout')
  async logout(@User() user: JwtPayload) {
    await this.authService.logout(user.sessionId);

    return {
      message: 'User successfully logout',
    };
  }

  @UseGuards(RefreshTokenGuard)
  @Get('refresh')
  async refresh(
    @User() user: RefreshPayload,
    @Headers('session-id') sessionId: string,
  ) {
    if (!sessionId) {
      throw new UnprocessableEntityException('No session id provided');
    }

    return this.authService.refreshTokens(
      user.sub,
      sessionId,
      user.refreshToken,
    );
  }
}
