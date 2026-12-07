import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AffiliatesController } from './affiliates.controller';
import { AffiliatesService } from './affiliates.service';
import { Affiliate, AffiliateSchema } from './schemas/affiliate.schema';
import { AffiliateReferral, AffiliateReferralSchema } from './schemas/affiliate-referral.schema';
import { AffiliateCommission, AffiliateCommissionSchema } from './schemas/affiliate-commission.schema';
import { AffiliateWithdrawal, AffiliateWithdrawalSchema } from './schemas/affiliate-withdrawal.schema';
import { User, UserSchema } from '../users/schemas/user.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Affiliate.name, schema: AffiliateSchema },
      { name: AffiliateReferral.name, schema: AffiliateReferralSchema },
      { name: AffiliateCommission.name, schema: AffiliateCommissionSchema },
      { name: AffiliateWithdrawal.name, schema: AffiliateWithdrawalSchema },
      { name: User.name, schema: UserSchema },
    ]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET') as string,
        signOptions: {
          expiresIn: (configService.get<string>('JWT_EXPIRES_IN') || '7d') as any,
        },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AffiliatesController],
  providers: [AffiliatesService],
  exports: [AffiliatesService],
})
export class AffiliatesModule {}
