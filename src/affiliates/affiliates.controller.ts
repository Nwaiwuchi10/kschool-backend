import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { AffiliatesService } from './affiliates.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('Affiliates')
@Controller('affiliates')
export class AffiliatesController {
  constructor(private readonly affiliatesService: AffiliatesService) {}

  @Post('register')
  @ApiOperation({ summary: 'Register a new Individual or School Affiliate account' })
  register(@Body() body: any) {
    return this.affiliatesService.register(body);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sign in to an Affiliate account via email or username' })
  login(@Body() body: { emailOrUsername?: string; email?: string; password?: string }) {
    return this.affiliatesService.login(body);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request affiliate password reset code' })
  forgotPassword(@Body() body: { email: string }) {
    return this.affiliatesService.forgotPassword(body.email);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset affiliate password with verification code' })
  resetPassword(@Body() body: { email: string; code: string; newPassword: string }) {
    return this.affiliatesService.resetPassword(body);
  }

  @Get('validate-code/:code')
  @ApiOperation({ summary: 'Validate an affiliate referral code (used during student/affiliate registration)' })
  validateCode(@Param('code') code: string) {
    return this.affiliatesService.validateCode(code);
  }

  // ===== Authenticated Affiliate Portal Endpoints =====

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  @ApiOperation({ summary: 'Get authenticated affiliate profile' })
  getMe(@Req() req: any) {
    return this.affiliatesService.getMe(req.user.id || req.user._id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch('me')
  @ApiOperation({ summary: 'Update authenticated affiliate profile, school info, or preferences' })
  updateMe(@Req() req: any, @Body() body: any) {
    return this.affiliatesService.updateMe(req.user.id || req.user._id, body);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('me/change-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Change affiliate password' })
  changePassword(
    @Req() req: any,
    @Body() body: { currentPassword: string; newPassword: string },
  ) {
    return this.affiliatesService.changePassword(
      req.user.id || req.user._id,
      body.currentPassword,
      body.newPassword,
    );
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('me/bank/initiate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Step 1: Initiate payout bank details update & generate verification code' })
  initiateBankUpdate(
    @Req() req: any,
    @Body() body: { bankName: string; accountName: string; accountNumber: string },
  ) {
    return this.affiliatesService.initiateBankUpdate(req.user.id || req.user._id, body);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('me/bank/verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Step 2: Verify and save payout bank details' })
  verifyBankUpdate(@Req() req: any, @Body() body: { code: string }) {
    return this.affiliatesService.verifyBankUpdate(req.user.id || req.user._id, body.code);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('me/request-deactivation')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request affiliate account deactivation' })
  requestDeactivation(@Req() req: any) {
    return this.affiliatesService.requestDeactivation(req.user.id || req.user._id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('me/request-deletion')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request affiliate account deletion' })
  requestDeletion(@Req() req: any) {
    return this.affiliatesService.requestDeletion(req.user.id || req.user._id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('dashboard')
  @ApiOperation({ summary: 'Get affiliate dashboard KPIs, referral code performance, chart series, and recent items' })
  getDashboard(@Req() req: any) {
    return this.affiliatesService.getDashboard(req.user.id || req.user._id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('referrals')
  @ApiOperation({ summary: 'List affiliate referrals with search and filters' })
  getReferrals(
    @Req() req: any,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('paymentStatus') paymentStatus?: string,
    @Query('dateRange') dateRange?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.affiliatesService.getReferrals(req.user.id || req.user._id, {
      search,
      status,
      paymentStatus,
      dateRange,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 10,
    });
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('referrals/:id')
  @ApiOperation({ summary: 'Get single referral details and eligible payment history' })
  getReferralDetails(@Req() req: any, @Param('id') id: string) {
    return this.affiliatesService.getReferralDetails(req.user.id || req.user._id, id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('earnings')
  @ApiOperation({ summary: 'Get affiliate earnings breakdown, withdrawal history, and commission history' })
  getEarnings(
    @Req() req: any,
    @Query('status') status?: string,
    @Query('dateRange') dateRange?: string,
  ) {
    return this.affiliatesService.getEarningsAndWithdrawals(req.user.id || req.user._id, {
      status,
      dateRange,
    });
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('withdrawals')
  @ApiOperation({ summary: 'Submit a new affiliate withdrawal request (Min ₦10,000)' })
  requestWithdrawal(
    @Req() req: any,
    @Body() body: { amount: number; bankName?: string; accountName?: string; accountNumber?: string },
  ) {
    return this.affiliatesService.requestWithdrawal(req.user.id || req.user._id, body);
  }

  // ===== Admin Portal Management Endpoints =====

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('admin/overview')
  @ApiOperation({ summary: 'Admin overview of all affiliates, referrals, commissions, and withdrawal requests' })
  getAdminOverview() {
    return this.affiliatesService.getAdminOverview();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('admin/managers')
  @ApiOperation({ summary: 'List assigned Affiliate Managers and assignable staff' })
  getAffiliateManagers() {
    return this.affiliatesService.getAffiliateManagers();
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Post('admin/managers')
  @ApiOperation({ summary: 'Create or assign an Affiliate Manager to manage the affiliate flow' })
  assignAffiliateManager(@Body() body: any) {
    return this.affiliatesService.assignAffiliateManager(body);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Delete('admin/managers/:id')
  @ApiOperation({ summary: 'Revoke Affiliate Manager access for a user' })
  revokeAffiliateManager(@Param('id') id: string) {
    return this.affiliatesService.revokeAffiliateManager(id);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch('admin/settings/default-rate')
  @ApiOperation({ summary: 'Apply a uniform default commission rate across all affiliates (default 10%)' })
  updateAllDefaultRates(@Body() body: { commissionRate: number }) {
    return this.affiliatesService.updateAllDefaultRates(body.commissionRate);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch('admin/:id')
  @ApiOperation({ summary: 'Admin update affiliate approval status or commission rate' })
  adminUpdateAffiliate(@Param('id') id: string, @Body() body: any) {
    return this.affiliatesService.adminUpdateAffiliate(id, body);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch('admin/withdrawals/:id')
  @ApiOperation({ summary: 'Admin update withdrawal request status (Processing, Paid, Rejected)' })
  adminUpdateWithdrawal(@Param('id') id: string, @Body() body: any) {
    return this.affiliatesService.adminUpdateWithdrawal(id, body);
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Patch('admin/commissions/:id')
  @ApiOperation({ summary: 'Admin update commission status (Approved, Paid, Reversed)' })
  adminUpdateCommission(@Param('id') id: string, @Body() body: any) {
    return this.affiliatesService.adminUpdateCommission(id, body);
  }
}
