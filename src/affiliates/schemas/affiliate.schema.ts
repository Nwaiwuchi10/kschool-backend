import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AffiliateDocument = Affiliate & Document;

export enum AffiliateType {
  INDIVIDUAL = 'individual',
  SCHOOL = 'school',
}

export enum AffiliateApprovalStatus {
  APPROVED = 'Approved',
  PENDING = 'Pending',
  SUSPENDED = 'Suspended',
  DEACTIVATED = 'Deactivated',
}

@Schema({ _id: false })
export class AffiliateBankDetails {
  @Prop({ default: '' })
  bankName: string;

  @Prop({ default: '' })
  accountName: string;

  @Prop({ default: '' })
  accountNumber: string;

  @Prop({ default: false })
  isVerified: boolean;

  @Prop({ type: Object, required: false })
  pendingUpdate?: {
    bankName: string;
    accountName: string;
    accountNumber: string;
    verificationCode: string;
    expiresAt: Date;
  };
}

@Schema({ _id: false })
export class AffiliateNotificationPrefs {
  @Prop({ default: true })
  newReferrals: boolean;

  @Prop({ default: true })
  successfulPayments: boolean;

  @Prop({ default: true })
  commissionUpdates: boolean;

  @Prop({ default: true })
  withdrawalUpdates: boolean;

  @Prop({ default: false })
  announcements: boolean;
}

@Schema({ timestamps: true })
export class Affiliate {
  @Prop({ required: true, unique: true })
  affiliateId: string; // e.g. KSM-AF-006482

  @Prop({ required: true, unique: true, uppercase: true, trim: true })
  referralCode: string; // e.g. SKMDU

  @Prop({ type: String, enum: AffiliateType, default: AffiliateType.INDIVIDUAL })
  affiliateType: AffiliateType;

  @Prop({ required: true, trim: true })
  fullName: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true, trim: true })
  phoneNumber: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  username: string;

  @Prop({ required: true })
  password: string;

  @Prop({ default: 'Nigeria' })
  country: string;

  @Prop({ default: '' })
  state: string;

  @Prop({ default: '' })
  city: string;

  @Prop({ default: '' })
  avatar?: string;

  // School-specific details
  @Prop({ default: '' })
  schoolName?: string;

  @Prop({ default: '' })
  schoolType?: string;

  @Prop({ default: '' })
  schoolAddress?: string;

  @Prop({ default: '' })
  schoolOfficialEmail?: string;

  @Prop({ default: '' })
  schoolWebsite?: string;

  @Prop({ default: '' })
  contactPersonName?: string;

  @Prop({ default: '' })
  contactPersonPosition?: string;

  @Prop({ required: false })
  numberOfStudents?: number;

  // Attribution if referred by another affiliate
  @Prop({ default: '' })
  referredByCode?: string;

  @Prop({ type: Types.ObjectId, ref: 'Affiliate', required: false })
  referredByAffiliate?: Types.ObjectId;

  @Prop({ type: String, enum: AffiliateApprovalStatus, default: AffiliateApprovalStatus.APPROVED })
  approvalStatus: AffiliateApprovalStatus;

  @Prop({ default: 10 })
  commissionRate: number; // 10% standard rate for both individual and school affiliates

  @Prop({ type: AffiliateBankDetails, default: () => ({}) })
  bankDetails: AffiliateBankDetails;

  @Prop({ type: AffiliateNotificationPrefs, default: () => ({}) })
  notificationPreferences: AffiliateNotificationPrefs;

  @Prop({ default: false })
  deactivationRequested: boolean;

  @Prop({ default: false })
  deletionRequested: boolean;

  @Prop()
  resetPasswordToken?: string;

  @Prop()
  resetPasswordExpires?: Date;
}

export const AffiliateSchema = SchemaFactory.createForClass(Affiliate);

AffiliateSchema.set('toJSON', {
  transform: (_doc, ret: any) => {
    delete ret.password;
    delete ret.resetPasswordToken;
    delete ret.resetPasswordExpires;
    if (ret.bankDetails?.pendingUpdate) {
      delete ret.bankDetails.pendingUpdate.verificationCode;
    }
    return ret;
  },
});
