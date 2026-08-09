import { Module } from '@nestjs/common';
import { LoyaltyModule } from './loyalty/loyalty.module';
import { PrismaService } from './prisma/prisma.service';

@Module({
  imports: [LoyaltyModule],
  providers: [PrismaService],
})
export class AppModule {}
