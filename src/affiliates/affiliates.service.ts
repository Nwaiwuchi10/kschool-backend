import {
  Injectable,
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
  Logger,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import {
  Affiliate,
  AffiliateDocument,
  AffiliateType,
  AffiliateApprovalStatus,
} from './schemas/affiliate.schema';
import { AffiliateReferral, AffiliateReferralDocument } from './schemas/affiliate-referral.schema';
import { AffiliateCommission, AffiliateCommissionDocument } from './schemas/affiliate-commission.schema';
import { AffiliateWithdrawal, AffiliateWithdrawalDocument } from './schemas/affiliate-withdrawal.schema';
import { User, UserDocument, UserRole } from '../users/schemas/user.schema';

const MIN_WITHDRAWAL_AMOUNT = 10000;

@Injectable()
export class AffiliatesService {
  private readonly logger = new Logger(AffiliatesService.name);

  constructor(
    @InjectModel(Affiliate.name) private affiliateModel: Model<AffiliateDocument>,
    @InjectModel(AffiliateReferral.name) private referralModel: Model<AffiliateReferralDocument>,
    @InjectModel(AffiliateCommission.name) private commissionModel: Model<AffiliateCommissionDocument>,
    @InjectModel(AffiliateWithdrawal.name) private withdrawalModel: Model<AffiliateWithdrawalDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwtService: JwtService,
  ) {}

  private async generateUniqueReferralCode(): Promise<string> {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    for (let attempt = 0; attempt < 20; attempt++) {
      let code = '';
      for (let i = 0; i < 5; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
      }
      const exists = await this.affiliateModel.findOne({ referralCode: code }).lean();
      if (!exists) return code;
    }
    return `KSM${Date.now().toString(36).slice(-4).toUpperCase()}`;
  }

  private async generateAffiliateId(): Promise<string> {
    const count = await this.affiliateModel.countDocuments();
    const num = (6400 + count + 1).toString().padStart(6, '0');
    const candidate = `KSM-AF-${num}`;
    const exists = await this.affiliateModel.findOne({ affiliateId: candidate }).lean();
    if (!exists) return candidate;
    return `KSM-AF-${Math.floor(100000 + Math.random() * 899999)}`;
  }

  private async generateReferralId(): Promise<string> {
    const count = await this.referralModel.countDocuments();
    const num = 1001 + count;
    const candidate = `RF-${num}`;
    const exists = await this.referralModel.findOne({ referralId: candidate }).lean();
    if (!exists) return candidate;
    return `RF-${Math.floor(1000 + Math.random() * 8999)}`;
  }

  private async generateWithdrawalRef(): Promise<string> {
    const year = new Date().getFullYear();
    const count = await this.withdrawalModel.countDocuments();
    const num = (count + 1).toString().padStart(4, '0');
    const candidate = `WD-${year}-${num}`;
    const exists = await this.withdrawalModel.findOne({ reference: candidate }).lean();
    if (!exists) return candidate;
    return `WD-${year}-${Math.floor(1000 + Math.random() * 8999)}`;
  }

  private generateAuthToken(affiliate: AffiliateDocument) {
    const payload = {
      email: affiliate.email,
      sub: affiliate._id.toString(),
      role: 'affiliate',
      affiliateId: affiliate.affiliateId,
    };
    return {
      access_token: this.jwtService.sign(payload),
      affiliate: affiliate.toJSON(),
    };
  }

  async register(body: any) {
    const email = (body.email || '').trim().toLowerCase();
    const username = (body.username || '').trim().toLowerCase();
    const fullName = (body.fullName || '').trim();
    const phoneNumber = (body.phoneNumber || '').trim();
    const password = body.password || '';
    const affiliateType: AffiliateType =
      body.affiliateType === 'school' ? AffiliateType.SCHOOL : AffiliateType.INDIVIDUAL;

    if (!fullName || !email || !phoneNumber || !username || !password) {
      throw new BadRequestException('Please complete all required registration fields.');
    }
    if (password.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters long.');
    }
    if (affiliateType === AffiliateType.SCHOOL && !body.schoolName?.trim()) {
      throw new BadRequestException('School Name is required for School Affiliate accounts.');
    }

    const existingEmail = await this.affiliateModel.findOne({ email }).lean();
    if (existingEmail) {
      throw new ConflictException('An affiliate account with this email already exists.');
    }
    const existingUsername = await this.affiliateModel.findOne({ username }).lean();
    if (existingUsername) {
      throw new ConflictException('This username is already taken. Please choose another.');
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const affiliateId = await this.generateAffiliateId();
    const referralCode = await this.generateUniqueReferralCode();
    const commissionRate = 10;

    // Optional referring affiliate code
    let referredByAffiliate: Types.ObjectId | undefined;
    const referredByCode = (body.referralCode || '').trim().toUpperCase();
    let referringAffiliateDoc: AffiliateDocument | null = null;
    if (referredByCode) {
      referringAffiliateDoc = await this.affiliateModel.findOne({ referralCode: referredByCode });
      if (referringAffiliateDoc) {
        referredByAffiliate = referringAffiliateDoc._id as Types.ObjectId;
      }
    }

    const created = await this.affiliateModel.create({
      affiliateId,
      referralCode,
      affiliateType,
      fullName,
      email,
      phoneNumber,
      username,
      password: hashedPassword,
      country: (body.country || 'Nigeria').trim(),
      state: (body.state || '').trim(),
      city: (body.city || '').trim(),
      schoolName: (body.schoolName || '').trim(),
      schoolType: (body.schoolType || '').trim(),
      schoolAddress: (body.schoolAddress || '').trim(),
      schoolOfficialEmail: (body.schoolOfficialEmail || '').trim().toLowerCase(),
      schoolWebsite: (body.schoolWebsite || '').trim(),
      contactPersonName: (body.contactPersonName || '').trim(),
      contactPersonPosition: (body.contactPersonPosition || '').trim(),
      numberOfStudents: body.numberOfStudents ? Number(body.numberOfStudents) : undefined,
      referredByCode: referringAffiliateDoc ? referredByCode : '',
      referredByAffiliate,
      approvalStatus: AffiliateApprovalStatus.APPROVED,
      commissionRate,
    });

    // Record affiliate-to-affiliate / school referral attribution if applicable
    if (referringAffiliateDoc) {
      const refId = await this.generateReferralId();
      await this.referralModel.create({
        referralId: refId,
        affiliate: referringAffiliateDoc._id,
        affiliateCodeUsed: referredByCode,
        referredUserId: created._id,
        referredName: affiliateType === AffiliateType.SCHOOL ? created.schoolName || fullName : fullName,
        referredEmail: email,
        accountType: affiliateType === AffiliateType.SCHOOL ? 'School' : 'Student',
        schoolName: created.schoolName || '',
        subscriptionStatus: 'Registered',
        paymentStatus: 'Not Paid',
        commissionStatus: 'Not Earned',
      });
    }

    return this.generateAuthToken(created);
  }

  async login(body: { emailOrUsername?: string; email?: string; password?: string }) {
    const identifier = (body.emailOrUsername || body.email || '').trim().toLowerCase();
    const password = body.password || '';

    if (!identifier || !password) {
      throw new BadRequestException('Please enter your email or username and password.');
    }

    const affiliate = await this.affiliateModel.findOne({
      $or: [{ email: identifier }, { username: identifier }],
    });

    if (!affiliate) {
      throw new UnauthorizedException('Invalid email/username or password.');
    }

    if (
      affiliate.approvalStatus === AffiliateApprovalStatus.SUSPENDED ||
      affiliate.approvalStatus === AffiliateApprovalStatus.DEACTIVATED
    ) {
      throw new UnauthorizedException(
        `Your affiliate account is currently ${affiliate.approvalStatus.toLowerCase()}. Please contact support@kschoolmate.com.`,
      );
    }

    const valid = await bcrypt.compare(password, affiliate.password);
    if (!valid) {
      throw new UnauthorizedException('Invalid email/username or password.');
    }

    return this.generateAuthToken(affiliate);
  }

  async forgotPassword(email: string) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const affiliate = await this.affiliateModel.findOne({ email: cleanEmail });
    if (!affiliate) {
      throw new NotFoundException('No affiliate account found with that email address.');
    }
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    affiliate.resetPasswordToken = code;
    affiliate.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await affiliate.save();
    return {
      message: 'A verification code has been generated for your affiliate account.',
      email: cleanEmail,
      devCode: code,
    };
  }

  async resetPassword(body: { email: string; code: string; newPassword: string }) {
    const cleanEmail = (body.email || '').trim().toLowerCase();
    const affiliate = await this.affiliateModel.findOne({ email: cleanEmail });
    if (
      !affiliate ||
      !affiliate.resetPasswordToken ||
      affiliate.resetPasswordToken !== (body.code || '').trim() ||
      !affiliate.resetPasswordExpires ||
      affiliate.resetPasswordExpires.getTime() < Date.now()
    ) {
      throw new BadRequestException('Invalid or expired verification code.');
    }
    if (!body.newPassword || body.newPassword.length < 6) {
      throw new BadRequestException('New password must be at least 6 characters.');
    }
    affiliate.password = await bcrypt.hash(body.newPassword, 10);
    affiliate.resetPasswordToken = undefined;
    affiliate.resetPasswordExpires = undefined;
    await affiliate.save();
    return { message: 'Password updated successfully. You can now sign in.' };
  }

  async validateCode(code: string) {
    const clean = (code || '').trim().toUpperCase();
    if (!clean) return { valid: false };
    const affiliate = await this.affiliateModel
      .findOne({ referralCode: clean, approvalStatus: AffiliateApprovalStatus.APPROVED })
      .select('affiliateId referralCode fullName schoolName affiliateType')
      .lean();
    if (!affiliate) return { valid: false };
    return {
      valid: true,
      referralCode: affiliate.referralCode,
      affiliateName:
        affiliate.affiliateType === AffiliateType.SCHOOL
          ? affiliate.schoolName || affiliate.fullName
          : affiliate.fullName,
      affiliateType: affiliate.affiliateType,
    };
  }

  async getMe(affiliateObjId: string) {
    const affiliate = await this.affiliateModel.findById(affiliateObjId);
    if (!affiliate) throw new NotFoundException('Affiliate account not found.');
    return affiliate.toJSON();
  }

  async updateMe(affiliateObjId: string, body: any) {
    const affiliate = await this.affiliateModel.findById(affiliateObjId);
    if (!affiliate) throw new NotFoundException('Affiliate account not found.');

    const editableFields = [
      'fullName',
      'phoneNumber',
      'country',
      'state',
      'city',
      'avatar',
      'schoolName',
      'schoolType',
      'schoolAddress',
      'schoolOfficialEmail',
      'schoolWebsite',
      'contactPersonName',
      'contactPersonPosition',
      'numberOfStudents',
    ];

    for (const field of editableFields) {
      if (body[field] !== undefined) {
        (affiliate as any)[field] =
          field === 'numberOfStudents'
            ? body[field] === '' || body[field] === null
              ? undefined
              : Number(body[field])
            : typeof body[field] === 'string'
              ? body[field].trim()
              : body[field];
      }
    }

    if (body.notificationPreferences && typeof body.notificationPreferences === 'object') {
      affiliate.notificationPreferences = {
        ...affiliate.notificationPreferences,
        ...body.notificationPreferences,
      };
    }

    await affiliate.save();
    return {
      message: 'Affiliate profile updated successfully.',
      affiliate: affiliate.toJSON(),
    };
  }

  async changePassword(affiliateObjId: string, currentPassword: string, newPassword: string) {
    const affiliate = await this.affiliateModel.findById(affiliateObjId);
    if (!affiliate) throw new NotFoundException('Affiliate account not found.');
    const ok = await bcrypt.compare(currentPassword || '', affiliate.password);
    if (!ok) throw new BadRequestException('Current password is incorrect.');
    if (!newPassword || newPassword.length < 6) {
      throw new BadRequestException('New password must be at least 6 characters.');
    }
    affiliate.password = await bcrypt.hash(newPassword, 10);
    await affiliate.save();
    return { message: 'Password changed successfully.' };
  }

  async initiateBankUpdate(
    affiliateObjId: string,
    body: { bankName: string; accountName: string; accountNumber: string },
  ) {
    const affiliate = await this.affiliateModel.findById(affiliateObjId);
    if (!affiliate) throw new NotFoundException('Affiliate account not found.');
    const bankName = (body.bankName || '').trim();
    const accountName = (body.accountName || '').trim();
    const accountNumber = (body.accountNumber || '').trim();
    if (!bankName || !accountName || !accountNumber) {
      throw new BadRequestException('Bank name, account name, and account number are required.');
    }

    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    affiliate.bankDetails = {
      ...(affiliate.bankDetails || { bankName: '', accountName: '', accountNumber: '', isVerified: false }),
      pendingUpdate: {
        bankName,
        accountName,
        accountNumber,
        verificationCode,
        expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      },
    };
    affiliate.markModified('bankDetails');
    await affiliate.save();

    return {
      message: 'Verification code generated. Enter the code to confirm your bank details.',
      verificationCode, // Returned for immediate UX confirmation alongside email
    };
  }

  async verifyBankUpdate(affiliateObjId: string, code: string) {
    const affiliate = await this.affiliateModel.findById(affiliateObjId);
    if (!affiliate) throw new NotFoundException('Affiliate account not found.');
    const pending = affiliate.bankDetails?.pendingUpdate;
    if (!pending) {
      throw new BadRequestException('No pending bank update found.');
    }
    if (
      pending.verificationCode !== (code || '').trim() ||
      new Date(pending.expiresAt).getTime() < Date.now()
    ) {
      throw new BadRequestException('Invalid or expired verification code.');
    }

    affiliate.bankDetails = {
      bankName: pending.bankName,
      accountName: pending.accountName,
      accountNumber: pending.accountNumber,
      isVerified: true,
    };
    affiliate.markModified('bankDetails');
    await affiliate.save();

    return {
      message: 'Bank details verified and saved successfully.',
      affiliate: affiliate.toJSON(),
    };
  }

  async requestDeactivation(affiliateObjId: string) {
    const affiliate = await this.affiliateModel.findById(affiliateObjId);
    if (!affiliate) throw new NotFoundException('Affiliate account not found.');
    affiliate.deactivationRequested = true;
    affiliate.approvalStatus = AffiliateApprovalStatus.DEACTIVATED;
    await affiliate.save();
    return { message: 'Your affiliate account deactivation request has been processed.' };
  }

  async requestDeletion(affiliateObjId: string) {
    const affiliate = await this.affiliateModel.findById(affiliateObjId);
    if (!affiliate) throw new NotFoundException('Affiliate account not found.');
    affiliate.deletionRequested = true;
    affiliate.approvalStatus = AffiliateApprovalStatus.DEACTIVATED;
    await affiliate.save();
    return { message: 'Your account deletion request has been submitted for administrator review.' };
  }

  /**
   * Compute financial balances consistently from commissions & withdrawals
   */
  private async computeBalances(affiliateObjId: Types.ObjectId | string) {
    const affId = new Types.ObjectId(affiliateObjId);
    const [commissions, withdrawals] = await Promise.all([
      this.commissionModel.find({ affiliate: affId }).lean(),
      this.withdrawalModel.find({ affiliate: affId }).lean(),
    ]);

    let pendingEarnings = 0;
    let approvedEarnings = 0;
    let paidEarnings = 0;
    let reversedCommissions = 0;

    for (const c of commissions) {
      if (c.status === 'Pending') pendingEarnings += c.commissionEarned;
      else if (c.status === 'Approved') approvedEarnings += c.commissionEarned;
      else if (c.status === 'Paid') paidEarnings += c.commissionEarned;
      else if (c.status === 'Reversed') reversedCommissions += c.commissionEarned;
    }

    let pendingOrProcessingWithdrawals = 0;
    let totalWithdrawn = 0;
    for (const w of withdrawals) {
      if (w.status === 'Paid') totalWithdrawn += w.amount;
      else if (w.status === 'Pending' || w.status === 'Approved' || w.status === 'Processing') {
        pendingOrProcessingWithdrawals += w.amount;
      }
    }

    const totalEarnings = pendingEarnings + approvedEarnings + paidEarnings;
    const availableBalance = Math.max(0, approvedEarnings - pendingOrProcessingWithdrawals);

    return {
      totalEarnings,
      pendingEarnings,
      approvedEarnings,
      paidEarnings,
      reversedCommissions,
      totalWithdrawn,
      pendingOrProcessingWithdrawals,
      availableBalance,
      commissions,
      withdrawals,
    };
  }

  async getDashboard(affiliateObjId: string) {
    const affiliate = await this.affiliateModel.findById(affiliateObjId);
    if (!affiliate) throw new NotFoundException('Affiliate account not found.');

    const affId = affiliate._id as Types.ObjectId;
    const [balances, referrals] = await Promise.all([
      this.computeBalances(affId),
      this.referralModel.find({ affiliate: affId }).sort({ createdAt: -1 }).lean(),
    ]);

    const totalReferrals = referrals.length;
    const successfulReferrals = referrals.filter((r) => r.paymentStatus === 'Paid').length;
    const paidCommissionReferrals = referrals.filter((r) => r.commissionStatus === 'Paid').length;

    // Build last 6 months chart data
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const monthlySeries: Array<{ month: string; paid: number; approved: number; pending: number; total: number }> = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      let paid = 0;
      let approved = 0;
      let pending = 0;

      for (const c of balances.commissions as any[]) {
        const cd = new Date(c.createdAt || Date.now());
        if (cd.getFullYear() === y && cd.getMonth() === m) {
          if (c.status === 'Paid') paid += c.commissionEarned;
          else if (c.status === 'Approved') approved += c.commissionEarned;
          else if (c.status === 'Pending') pending += c.commissionEarned;
        }
      }

      monthlySeries.push({
        month: monthNames[m],
        paid,
        approved,
        pending,
        total: paid + approved + pending,
      });
    }

    const recentTransactions = [...balances.commissions]
      .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 5);

    return {
      affiliate: affiliate.toJSON(),
      kpis: {
        totalReferrals,
        successfulReferrals,
        paidCommissionReferrals,
        pendingCommissions: balances.pendingEarnings,
        availableBalance: balances.availableBalance,
        totalEarnings: balances.totalEarnings,
        approvedEarnings: balances.approvedEarnings,
        paidEarnings: balances.paidEarnings,
        reversedCommissions: balances.reversedCommissions,
        totalWithdrawn: balances.totalWithdrawn,
        minWithdrawalAmount: MIN_WITHDRAWAL_AMOUNT,
      },
      monthlySeries,
      recentReferrals: referrals.slice(0, 5),
      recentTransactions,
    };
  }

  async getReferrals(
    affiliateObjId: string,
    filters: { search?: string; status?: string; paymentStatus?: string; dateRange?: string; page?: number; limit?: number },
  ) {
    const affId = new Types.ObjectId(affiliateObjId);
    const allReferrals = await this.referralModel.find({ affiliate: affId }).sort({ createdAt: -1 }).lean();

    const summary = {
      totalReferrals: allReferrals.length,
      registered: allReferrals.filter((r) => r.subscriptionStatus === 'Registered').length,
      activeSubscribers: allReferrals.filter((r) => r.subscriptionStatus === 'Active Subscriber').length,
      pendingPayments: allReferrals.filter((r) => r.paymentStatus === 'Pending').length,
      successfulPayments: allReferrals.filter((r) => r.paymentStatus === 'Paid').length,
    };

    let filtered = allReferrals;
    if (filters.search?.trim()) {
      const q = filters.search.trim().toLowerCase();
      filtered = filtered.filter(
        (r) =>
          r.referredName.toLowerCase().includes(q) ||
          r.referralId.toLowerCase().includes(q) ||
          (r.schoolName || '').toLowerCase().includes(q),
      );
    }
    if (filters.status && filters.status !== 'all') {
      filtered = filtered.filter((r) => r.subscriptionStatus === filters.status);
    }
    if (filters.paymentStatus && filters.paymentStatus !== 'all') {
      filtered = filtered.filter((r) => r.paymentStatus === filters.paymentStatus);
    }
    if (filters.dateRange && filters.dateRange !== 'all') {
      const days = Number(filters.dateRange);
      if (!isNaN(days) && days > 0) {
        const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
        filtered = filtered.filter((r: any) => new Date(r.createdAt).getTime() >= cutoff);
      }
    }

    const page = Math.max(1, Number(filters.page) || 1);
    const limit = Math.max(1, Math.min(50, Number(filters.limit) || 10));
    const total = filtered.length;
    const items = filtered.slice((page - 1) * limit, page * limit);

    return {
      summary,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      items,
    };
  }

  async getReferralDetails(affiliateObjId: string, referralDocId: string) {
    const referral = await this.referralModel
      .findOne({ _id: referralDocId, affiliate: new Types.ObjectId(affiliateObjId) })
      .lean();
    if (!referral) throw new NotFoundException('Referral record not found.');
    return referral;
  }

  async getEarningsAndWithdrawals(affiliateObjId: string, filters: { status?: string; dateRange?: string }) {
    const affiliate = await this.affiliateModel.findById(affiliateObjId);
    if (!affiliate) throw new NotFoundException('Affiliate account not found.');

    const balances = await this.computeBalances(affiliate._id as Types.ObjectId);
    const dash = await this.getDashboard(affiliateObjId);

    let commissions = [...balances.commissions].sort(
      (a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    if (filters.status && filters.status !== 'all') {
      commissions = commissions.filter((c) => c.status === filters.status);
    }
    if (filters.dateRange && filters.dateRange !== 'all') {
      const days = Number(filters.dateRange);
      if (!isNaN(days) && days > 0) {
        const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
        commissions = commissions.filter((c: any) => new Date(c.createdAt).getTime() >= cutoff);
      }
    }

    const withdrawals = [...balances.withdrawals].sort(
      (a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    return {
      affiliate: affiliate.toJSON(),
      kpis: dash.kpis,
      monthlySeries: dash.monthlySeries,
      withdrawals,
      commissions,
    };
  }

  async requestWithdrawal(
    affiliateObjId: string,
    body: { amount: number; bankName?: string; accountName?: string; accountNumber?: string },
  ) {
    const affiliate = await this.affiliateModel.findById(affiliateObjId);
    if (!affiliate) throw new NotFoundException('Affiliate account not found.');

    const amount = Number(body.amount || 0);
    if (isNaN(amount) || amount < MIN_WITHDRAWAL_AMOUNT) {
      throw new BadRequestException(
        `Minimum withdrawal amount is ₦${MIN_WITHDRAWAL_AMOUNT.toLocaleString()}.`,
      );
    }

    const balances = await this.computeBalances(affiliate._id as Types.ObjectId);
    if (amount > balances.availableBalance) {
      throw new BadRequestException(
        `Requested amount exceeds your available balance (₦${balances.availableBalance.toLocaleString()}).`,
      );
    }

    const bankName = (body.bankName || affiliate.bankDetails?.bankName || '').trim();
    const accountName = (body.accountName || affiliate.bankDetails?.accountName || '').trim();
    const accountNumber = (body.accountNumber || affiliate.bankDetails?.accountNumber || '').trim();

    if (!bankName || !accountName || !accountNumber) {
      throw new BadRequestException('Please provide valid payout bank account details.');
    }

    // Persist bank details if affiliate didn't have any saved yet
    if (!affiliate.bankDetails?.accountNumber) {
      affiliate.bankDetails = {
        bankName,
        accountName,
        accountNumber,
        isVerified: true,
      };
      affiliate.markModified('bankDetails');
      await affiliate.save();
    }

    const reference = await this.generateWithdrawalRef();
    const withdrawal = await this.withdrawalModel.create({
      reference,
      affiliate: affiliate._id,
      amount,
      bankName,
      accountName,
      accountNumber,
      status: 'Pending',
    });

    return {
      message: 'Withdrawal request submitted for administrator review.',
      withdrawal,
    };
  }

  /**
   * HOOK 1: Called when a new student registers in mobile app / auth with an optional referralCode
   */
  async recordStudentRegistrationReferral(user: any, referralCode?: string) {
    const cleanCode = (referralCode || '').trim().toUpperCase();
    if (!cleanCode) return null;

    try {
      const affiliate = await this.affiliateModel.findOne({
        referralCode: cleanCode,
        approvalStatus: AffiliateApprovalStatus.APPROVED,
      });
      if (!affiliate) {
        this.logger.warn(`Student registered with unknown/inactive referral code: ${cleanCode}`);
        return null;
      }

      const existing = await this.referralModel.findOne({ referredUserId: user._id });
      if (existing) return existing;

      const referralId = await this.generateReferralId();
      const referral = await this.referralModel.create({
        referralId,
        affiliate: affiliate._id,
        affiliateCodeUsed: cleanCode,
        referredUserId: user._id,
        referredName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email,
        referredEmail: user.email || '',
        accountType: 'Student',
        schoolName: user.school || '',
        subscriptionStatus: 'Registered',
        paymentStatus: 'Not Paid',
        commissionStatus: 'Not Earned',
      });

      this.logger.log(
        `Attributed student ${user.email} to affiliate ${affiliate.affiliateId} (${cleanCode}) -> ${referralId}`,
      );
      return referral;
    } catch (err: any) {
      this.logger.error(`Failed to record student referral: ${err.message}`);
      return null;
    }
  }

  /**
   * HOOK 2: Called when a student completes a verified subscription payment (Paystack / Monnify)
   */
  async recordSubscriptionPayment(userId: string, amountPaid: number, paymentReference: string) {
    if (!userId || !amountPaid || amountPaid <= 0) return null;

    try {
      const referral = await this.referralModel.findOne({
        referredUserId: new Types.ObjectId(userId),
      });
      if (!referral) return null;

      // Prevent duplicate commission for the same payment reference
      if (paymentReference) {
        const dup = await this.commissionModel.findOne({ paymentReference }).lean();
        if (dup) return dup;
      }

      const affiliate = await this.affiliateModel.findById(referral.affiliate);
      if (!affiliate) return null;

      const rate = affiliate.commissionRate || 10;
      const commissionEarned = Math.round((amountPaid * rate) / 100);

      const commission = await this.commissionModel.create({
        affiliate: affiliate._id,
        referral: referral._id,
        referralId: referral.referralId,
        referredName: referral.referredName,
        paymentReference,
        transactionAmount: amountPaid,
        commissionRate: rate,
        commissionEarned,
        status: 'Approved',
      });

      referral.subscriptionStatus = 'Active Subscriber';
      referral.paymentStatus = 'Paid';
      referral.commissionStatus = 'Approved';
      referral.totalPaymentsAmount = (referral.totalPaymentsAmount || 0) + amountPaid;
      referral.totalCommissionEarned = (referral.totalCommissionEarned || 0) + commissionEarned;
      referral.paymentHistory = [
        ...(referral.paymentHistory || []),
        {
          date: new Date(),
          amount: amountPaid,
          status: 'Paid',
          description: 'Subscription payment',
          reference: paymentReference,
        },
      ];
      await referral.save();

      this.logger.log(
        `Credited ₦${commissionEarned} (${rate}%) commission to affiliate ${affiliate.affiliateId} for payment ${paymentReference}`,
      );
      return commission;
    } catch (err: any) {
      this.logger.error(`Failed to record affiliate commission for payment ${paymentReference}: ${err.message}`);
      return null;
    }
  }

  /**
   * ADMIN ENDPOINTS — Sync with kschool-admin Back Office
   */
  async getAdminOverview() {
    const [affiliates, referrals, commissions, withdrawals] = await Promise.all([
      this.affiliateModel.find().sort({ createdAt: -1 }).lean(),
      this.referralModel
        .find()
        .populate('affiliate', 'affiliateId fullName schoolName referralCode affiliateType')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      this.commissionModel
        .find()
        .populate('affiliate', 'affiliateId fullName schoolName referralCode')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
      this.withdrawalModel
        .find()
        .populate('affiliate', 'affiliateId fullName schoolName email referralCode')
        .sort({ createdAt: -1 })
        .limit(100)
        .lean(),
    ]);

    // Compute per-affiliate summary stats
    const affiliateRows = affiliates.map((aff: any) => {
      const affIdStr = aff._id.toString();
      const affRefs = referrals.filter((r: any) => (r.affiliate?._id || r.affiliate)?.toString() === affIdStr);
      const affComms = commissions.filter((c: any) => (c.affiliate?._id || c.affiliate)?.toString() === affIdStr);
      const totalEarned = affComms
        .filter((c: any) => c.status !== 'Reversed')
        .reduce((sum: number, c: any) => sum + (c.commissionEarned || 0), 0);
      const { password, resetPasswordToken, resetPasswordExpires, ...safe } = aff;
      return {
        ...safe,
        referralsCount: affRefs.length,
        paidReferralsCount: affRefs.filter((r: any) => r.paymentStatus === 'Paid').length,
        totalEarned,
      };
    });

    const totalCommissionsEarned = commissions
      .filter((c: any) => c.status !== 'Reversed')
      .reduce((sum: number, c: any) => sum + (c.commissionEarned || 0), 0);
    const totalPaidOut = withdrawals
      .filter((w: any) => w.status === 'Paid')
      .reduce((sum: number, w: any) => sum + (w.amount || 0), 0);
    const pendingWithdrawals = withdrawals.filter(
      (w: any) => w.status === 'Pending' || w.status === 'Approved' || w.status === 'Processing',
    );
    const pendingWithdrawalsCount = pendingWithdrawals.length;
    const pendingWithdrawalsAmount = pendingWithdrawals.reduce(
      (sum: number, w: any) => sum + (w.amount || 0),
      0,
    );

    // Commission breakdown by status
    const commissionBreakdown = {
      total: totalCommissionsEarned,
      pending: commissions
        .filter((c: any) => c.status === 'Pending')
        .reduce((s: number, c: any) => s + (c.commissionEarned || 0), 0),
      approved: commissions
        .filter((c: any) => c.status === 'Approved')
        .reduce((s: number, c: any) => s + (c.commissionEarned || 0), 0),
      paid: commissions
        .filter((c: any) => c.status === 'Paid')
        .reduce((s: number, c: any) => s + (c.commissionEarned || 0), 0),
      reversed: commissions
        .filter((c: any) => c.status === 'Reversed')
        .reduce((s: number, c: any) => s + (c.commissionEarned || 0), 0),
    };

    // 6-month Monthly Performance series (Registrations, Successful Paid Referrals, Commissions)
    const now = new Date();
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyPerformance: {
      month: string;
      year: number;
      registrations: number;
      successfulReferrals: number;
      commissions: number;
    }[] = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const m = d.getMonth();
      const y = d.getFullYear();

      const monthRefs = referrals.filter((r: any) => {
        const dt = new Date(r.createdAt);
        return dt.getMonth() === m && dt.getFullYear() === y;
      });
      const monthComms = commissions.filter((c: any) => {
        const dt = new Date(c.createdAt);
        return dt.getMonth() === m && dt.getFullYear() === y && c.status !== 'Reversed';
      });

      monthlyPerformance.push({
        month: monthNames[m],
        year: y,
        registrations: monthRefs.length,
        successfulReferrals: monthRefs.filter((r: any) => r.paymentStatus === 'Paid').length,
        commissions: monthComms.reduce((s: number, c: any) => s + (c.commissionEarned || 0), 0),
      });
    }

    return {
      summary: {
        totalAffiliates: affiliates.length,
        pendingApplications: affiliates.filter((a: any) => a.approvalStatus === 'Pending').length,
        approvedAffiliates: affiliates.filter((a: any) => a.approvalStatus === 'Approved').length,
        individualAffiliates: affiliates.filter((a: any) => a.affiliateType === 'individual').length,
        schoolAffiliates: affiliates.filter((a: any) => a.affiliateType === 'school').length,
        totalReferrals: referrals.length,
        successfulPaidReferrals: referrals.filter((r: any) => r.paymentStatus === 'Paid').length,
        totalCommissionsEarned,
        totalPaidOut,
        pendingWithdrawalsCount,
        pendingWithdrawalsAmount,
        defaultCommissionRate: 10,
      },
      commissionBreakdown,
      monthlyPerformance,
      affiliates: affiliateRows,
      withdrawals,
      referrals,
      commissions,
    };
  }

  async adminUpdateAffiliate(
    id: string,
    body: { approvalStatus?: AffiliateApprovalStatus; commissionRate?: number },
  ) {
    const affiliate = await this.affiliateModel.findById(id);
    if (!affiliate) throw new NotFoundException('Affiliate not found.');

    if (body.approvalStatus) {
      affiliate.approvalStatus = body.approvalStatus;
    }
    if (body.commissionRate !== undefined && !isNaN(Number(body.commissionRate))) {
      affiliate.commissionRate = Math.max(0, Math.min(100, Number(body.commissionRate)));
    }
    await affiliate.save();
    return {
      message: 'Affiliate updated successfully.',
      affiliate: affiliate.toJSON(),
    };
  }

  async adminUpdateWithdrawal(
    withdrawalId: string,
    body: {
      status: 'Pending' | 'Approved' | 'Processing' | 'Paid' | 'Rejected';
      adminNote?: string;
      paymentReference?: string;
    },
  ) {
    const withdrawal = await this.withdrawalModel.findById(withdrawalId);
    if (!withdrawal) throw new NotFoundException('Withdrawal request not found.');

    const prevStatus = withdrawal.status;
    withdrawal.status = body.status;
    if (body.adminNote !== undefined) {
      withdrawal.adminNote = body.adminNote;
    }
    if (body.paymentReference !== undefined) {
      withdrawal.paymentReference = body.paymentReference.trim();
    }
    if (body.status === 'Approved' && !withdrawal.approvedAt) {
      withdrawal.approvedAt = new Date();
    }
    if (body.status === 'Paid' || body.status === 'Rejected') {
      if (body.status === 'Paid' && !withdrawal.approvedAt) {
        withdrawal.approvedAt = new Date();
      }
      withdrawal.processedAt = new Date();
    }
    await withdrawal.save();

    // When marked Paid for the first time, mark oldest Approved commissions up to withdrawal amount as Paid
    if (body.status === 'Paid' && prevStatus !== 'Paid') {
      let remaining = withdrawal.amount;
      const approvedComms = await this.commissionModel
        .find({ affiliate: withdrawal.affiliate, status: 'Approved' })
        .sort({ createdAt: 1 });
      for (const comm of approvedComms) {
        if (remaining <= 0) break;
        comm.status = 'Paid';
        await comm.save();
        if (comm.referral) {
          await this.referralModel.findByIdAndUpdate(comm.referral, { commissionStatus: 'Paid' });
        }
        remaining -= comm.commissionEarned;
      }
    }

    return {
      message: `Withdrawal status updated to ${body.status}.`,
      withdrawal,
    };
  }

  async adminUpdateCommission(
    commissionId: string,
    body: { status: 'Pending' | 'Approved' | 'Paid' | 'Reversed' },
  ) {
    const comm = await this.commissionModel.findById(commissionId);
    if (!comm) throw new NotFoundException('Commission record not found.');
    comm.status = body.status;
    await comm.save();
    if (comm.referral) {
      await this.referralModel.findByIdAndUpdate(comm.referral, { commissionStatus: body.status });
    }
    return { message: `Commission updated to ${body.status}.`, commission: comm };
  }

  /**
   * AFFILIATE MANAGER ASSIGNMENT (Admin assigns managers dedicated to the Affiliate flow)
   */
  async getAffiliateManagers() {
    const [managers, assignableStaff] = await Promise.all([
      this.userModel
        .find({
          $or: [
            { role: UserRole.AFFILIATE_MANAGER },
            { permissions: 'affiliates' },
          ],
        })
        .sort({ createdAt: -1 })
        .lean(),
      this.userModel
        .find({
          role: UserRole.TEACHER,
          permissions: { $ne: 'affiliates' },
        })
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const sanitize = (u: any) => ({
      _id: u._id,
      firstName: u.firstName,
      lastName: u.lastName,
      fullName: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email,
      email: u.email,
      phoneNumber: u.phoneNumber || '',
      role: u.role,
      permissions: u.permissions || [],
      createdAt: u.createdAt,
    });

    return {
      managers: managers.map(sanitize),
      assignableStaff: assignableStaff.map(sanitize),
    };
  }

  async assignAffiliateManager(body: {
    userId?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    phoneNumber?: string;
    password?: string;
  }) {
    // Mode 1: Assign an existing staff/user by userId
    if (body.userId) {
      const existing = await this.userModel.findById(body.userId);
      if (!existing) throw new NotFoundException('User not found.');
      const perms = Array.isArray(existing.permissions) ? existing.permissions : [];
      if (!perms.includes('affiliates')) {
        existing.permissions = [...perms, 'affiliates'];
      }
      if (existing.role === UserRole.STUDENT) {
        existing.role = UserRole.AFFILIATE_MANAGER;
      }
      await existing.save();
      return {
        message: `${existing.firstName} ${existing.lastName} has been assigned to manage the Affiliate flow.`,
        manager: existing.toJSON(),
      };
    }

    // Mode 2: Create or promote by email
    const email = (body.email || '').trim().toLowerCase();
    const firstName = (body.firstName || '').trim();
    const lastName = (body.lastName || '').trim();
    if (!email) {
      throw new BadRequestException('Email address is required to assign an Affiliate Manager.');
    }

    const existingByEmail = await this.userModel.findOne({ email });
    if (existingByEmail) {
      const perms = Array.isArray(existingByEmail.permissions) ? existingByEmail.permissions : [];
      if (!perms.includes('affiliates')) {
        existingByEmail.permissions = [...perms, 'affiliates'];
      }
      if (existingByEmail.role !== UserRole.ADMIN) {
        existingByEmail.role = UserRole.AFFILIATE_MANAGER;
      }
      if (body.password && body.password.trim().length >= 6) {
        existingByEmail.password = await bcrypt.hash(body.password.trim(), 10);
      }
      await existingByEmail.save();
      return {
        message: `${existingByEmail.firstName} ${existingByEmail.lastName} has been assigned as an Affiliate Manager.`,
        manager: existingByEmail.toJSON(),
      };
    }

    if (!firstName || !lastName) {
      throw new BadRequestException('First name and last name are required for a new Affiliate Manager.');
    }

    const rawPassword =
      body.password && body.password.trim().length >= 6
        ? body.password.trim()
        : `KSM-${Math.random().toString(36).slice(2, 8).toUpperCase()}26`;
    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    const created = await this.userModel.create({
      firstName,
      lastName,
      email,
      phoneNumber: (body.phoneNumber || '').trim(),
      password: hashedPassword,
      role: UserRole.AFFILIATE_MANAGER,
      permissions: ['affiliates'],
      school: 'KSCHOOLMATE Affiliate Programme',
    });

    return {
      message: `Affiliate Manager ${firstName} ${lastName} created and assigned successfully.`,
      manager: created.toJSON(),
      temporaryPassword: rawPassword,
    };
  }

  async revokeAffiliateManager(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('Manager not found.');

    user.permissions = (user.permissions || []).filter((p) => p !== 'affiliates');
    if (user.role === UserRole.AFFILIATE_MANAGER) {
      user.role = UserRole.TEACHER;
    }
    await user.save();
    return {
      message: `Affiliate management access revoked for ${user.firstName} ${user.lastName}.`,
    };
  }

  async updateAllDefaultRates(commissionRate: number) {
    const rate = Math.max(0, Math.min(100, Number(commissionRate)));
    if (isNaN(rate)) throw new BadRequestException('Invalid commission rate.');
    await this.affiliateModel.updateMany({}, { $set: { commissionRate: rate } });
    return {
      message: `Updated all affiliate commission rates to ${rate}%.`,
      commissionRate: rate,
    };
  }
}
