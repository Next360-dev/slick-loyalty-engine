import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { LOYALTY_CONFIG } from '../shared/config';
import { LoyaltyService } from '../loyalty/loyalty.service';

@Injectable()
export class ReferralsService {
  constructor(
    private prisma: PrismaService,
    private loyaltyService: LoyaltyService,
  ) {}

  /**
   * Generate a unique referral code for a user
   */
  async generateReferralCode(userId: string): Promise<string> {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');

    // Check if user already has a code
    if (user.referralCode) {
      return user.referralCode;
    }

    // Generate unique code
    let code: string;
    let isUnique = false;

    while (!isUnique) {
      const random = Math.random()
        .toString(36)
        .substring(2, 2 + LOYALTY_CONFIG.referral.codeLength)
        .toUpperCase();
      code = `${LOYALTY_CONFIG.referral.codePrefix}-${random}`;

      const existing = await this.prisma.user.findFirst({
        where: { referralCode: code },
      });

      if (!existing) {
        isUnique = true;
      }
    }

    await this.prisma.user.update({
      where: { id: userId },
      data: { referralCode: code },
    });

    return code!;
  }

  /**
   * Validate a referral code and create referral record
   */
  async validateAndCreateReferral(
    newUserId: string,
    referralCode: string,
  ): Promise<boolean> {
    // Find referrer by code
    const referrer = await this.prisma.user.findFirst({
      where: { referralCode },
    });

    if (!referrer) {
      throw new BadRequestException('Invalid referral code');
    }

    // Can't refer yourself
    if (referrer.id === newUserId) {
      throw new BadRequestException('Cannot refer yourself');
    }

    // Check if user already has a referral
    const existingReferral = await this.prisma.referral.findFirst({
      where: { referredUserId: newUserId },
    });

    if (existingReferral) {
      throw new BadRequestException('User already has a referral');
    }

    // Create referral record
    await this.prisma.referral.create({
      data: {
        referrerId: referrer.id,
        referredUserId: newUserId,
        status: 'PENDING',
        rewardPoints: LOYALTY_CONFIG.referral.rewardPoints,
      },
    });

    // Link referredBy on new user
    await this.prisma.user.update({
      where: { id: newUserId },
      data: { referredBy: referrer.id },
    });

    return true;
  }

  /**
   * Process referral reward when referred user makes first purchase
   */
  async processReferralReward(userId: string, purchaseId: string) {
    // Check if this is user's first purchase
    const purchaseCount = await this.prisma.purchase.count({
      where: { userId },
    });

    if (purchaseCount !== 1) {
      return null; // Not first purchase
    }

    // Find pending referral for this user
    const referral = await this.prisma.referral.findFirst({
      where: {
        referredUserId: userId,
        status: 'PENDING',
        createdAt: {
          gte: new Date(
            Date.now() - LOYALTY_CONFIG.referral.expiryDays * 24 * 60 * 60 * 1000,
          ),
        },
      },
    });

    if (!referral) {
      return null; // No pending referral or expired
    }

    // Mark referral as rewarded
    await this.prisma.referral.update({
      where: { id: referral.id },
      data: {
        status: 'REWARDED',
        rewardedAt: new Date(),
      },
    });

    // Award points to referrer
    const points = LOYALTY_CONFIG.referral.rewardPoints;
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 12);

    await this.prisma.$transaction([
      this.prisma.pointsLedger.create({
        data: {
          userId: referral.referrerId,
          points,
          transactionType: 'REFERRAL_REWARD',
          sourceId: referral.id,
          description: `Referral reward for referring user`,
          expiresAt,
        },
      }),
      this.prisma.userMetrics.update({
        where: { userId: referral.referrerId },
        data: { pointsBalance: { increment: points } },
      }),
    ]);

    // Recalculate referrer's tier
    await this.loyaltyService.recalculateTier(referral.referrerId);

    return {
      referrerId: referral.referrerId,
      pointsAwarded: points,
    };
  }

  /**
   * Get user's referral stats
   */
  async getReferralStats(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { referralCode: true },
    });

    if (!user) throw new NotFoundException('User not found');

    // Generate code if not exists
    if (!user.referralCode) {
      await this.generateReferralCode(userId);
    }

    const [sentReferrals, receivedReferral] = await Promise.all([
      this.prisma.referral.findMany({
        where: { referrerId: userId },
        include: {
          referredUser: {
            select: { id: true, name: true, email: true },
          },
        },
      }),
      this.prisma.referral.findFirst({
        where: { referredUserId: userId },
        include: {
          referrer: {
            select: { id: true, name: true, email: true },
          },
        },
      }),
    ]);

    const stats = {
      referralCode: user.referralCode,
      totalReferrals: sentReferrals.length,
      successfulReferrals: sentReferrals.filter((r) => r.status === 'REWARDED')
        .length,
      pendingReferrals: sentReferrals.filter((r) => r.status === 'PENDING')
        .length,
      totalPointsEarned: sentReferrals
        .filter((r) => r.status === 'REWARDED')
        .reduce((sum, r) => sum + r.rewardPoints, 0),
      referrals: sentReferrals,
      referredBy: receivedReferral?.referrer || null,
    };

    return stats;
  }
}
