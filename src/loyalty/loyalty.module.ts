import { Module } from '@nestjs/common';
import { LoyaltyController } from './loyalty.controller';
import { LoyaltyService } from './loyalty.service';
import { ReferralsService } from '../referrals/referrals.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [LoyaltyController],
  providers: [LoyaltyService, ReferralsService, PrismaService],
  exports: [LoyaltyService, ReferralsService],
})
export class LoyaltyModule {}
