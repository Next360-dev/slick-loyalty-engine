import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Param,
  UseGuards,
  Request,
} from '@nestjs/common';
import { LoyaltyService } from './loyalty.service';
import { ReferralsService } from '../referrals/referrals.service';
import { LOYALTY_CONFIG } from '../shared/config';

@Controller('loyalty')
export class LoyaltyController {
  constructor(
    private loyaltyService: LoyaltyService,
    private referralsService: ReferralsService,
  ) {}

  // ─── Loyalty Status ────────────────────────────────────────────────────────

  /**
   * GET /loyalty/me
   * Get user's loyalty status (points, tier, progress)
   */
  @Get('me')
  async getLoyaltyStatus(@Request() req) {
    const userId = req.user.id;
    return this.loyaltyService.getLoyaltyStatus(userId);
  }

  /**
   * GET /loyalty/tiers
   * Get all available tiers and benefits
   */
  @Get('tiers')
  getTiers() {
    return LOYALTY_CONFIG.tiers;
  }

  // ─── Points Operations ─────────────────────────────────────────────────────

  /**
   * GET /loyalty/balance
   * Get current points balance
   */
  @Get('balance')
  async getBalance(@Request() req) {
    const userId = req.user.id;
    const status = await this.loyaltyService.getLoyaltyStatus(userId);
    return { balance: status.pointsBalance };
  }

  /**
   * GET /loyalty/ledger
   * Get points transaction history
   */
  @Get('ledger')
  async getLedger(
    @Request() req,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const userId = req.user.id;
    const pageNum = parseInt(page || '1', 10);
    const limitNum = parseInt(limit || '20', 10);
    return this.loyaltyService.getLedger(userId, pageNum, limitNum);
  }

  /**
   * POST /loyalty/redeem
   * Redeem points
   */
  @Post('redeem')
  async redeemPoints(
    @Request() req,
    @Body() body: { points: number },
  ) {
    const userId = req.user.id;
    return this.loyaltyService.redeemPoints(userId, body.points);
  }

  // ─── Referrals ─────────────────────────────────────────────────────────────

  /**
   * GET /loyalty/referrals
   * Get user's referral stats and code
   */
  @Get('referrals')
  async getReferrals(@Request() req) {
    const userId = req.user.id;
    return this.referralsService.getReferralStats(userId);
  }

  /**
   * POST /loyalty/referrals/validate
   * Validate a referral code (used at signup)
   */
  @Post('referrals/validate')
  async validateReferral(
    @Request() req,
    @Body() body: { referralCode: string },
  ) {
    const userId = req.user.id;
    return this.referralsService.validateAndCreateReferral(
      userId,
      body.referralCode,
    );
  }

  // ─── Admin/Internal Endpoints ──────────────────────────────────────────────

  /**
   * POST /loyalty/award/purchase
   * Award points for a purchase (called internally by order service)
   */
  @Post('award/purchase')
  async awardPurchasePoints(
    @Body() body: { userId: string; purchaseId: string; amount: number },
  ) {
    return this.loyaltyService.awardPurchasePoints(
      body.userId,
      body.purchaseId,
      body.amount,
    );
  }

  /**
   * POST /loyalty/award/review
   * Award points for a review
   */
  @Post('award/review')
  async awardReviewPoints(
    @Body() body: { userId: string; productId: string },
  ) {
    return this.loyaltyService.awardReviewPoints(
      body.userId,
      body.productId,
    );
  }

  /**
   * POST /loyalty/award/birthday
   * Award birthday bonus points
   */
  @Post('award/birthday')
  async awardBirthdayPoints(@Body() body: { userId: string }) {
    return this.loyaltyService.awardBirthdayPoints(body.userId);
  }

  /**
   * POST /loyalty/referral/process
   * Process referral reward (called internally after first purchase)
   */
  @Post('referral/process')
  async processReferralReward(
    @Body() body: { userId: string; purchaseId: string },
  ) {
    return this.referralsService.processReferralReward(
      body.userId,
      body.purchaseId,
    );
  }

  /**
   * POST /loyalty/tier/recalculate
   * Recalculate user's tier (can be called manually or by scheduler)
   */
  @Post('tier/recalculate')
  async recalculateTier(@Body() body: { userId: string }) {
    return this.loyaltyService.recalculateTier(body.userId);
  }
}
