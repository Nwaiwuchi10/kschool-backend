import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AffiliateReferralDocument = AffiliateReferral & Document;

@Schema({ _id: false })
export class ReferralPaymentEntry {
  @Prop({ required: true })
  date: Date;

  @Prop({ required: true })
  amount: number;

  @Prop({ default: 'Paid' })
  status: string;

  @Prop({ default: 'Subscription payment' })
  description: string;

  @Prop()
  reference?: string;
}

@Schema({ timestamps: true })
export class AffiliateReferral {
  @Prop({ required: true, unique: true })
  referralId: string; // e.g. RF-1086

  @Prop({ type: Types.ObjectId, ref: 'Affiliate', required: true, index: true })
  affiliate: Types.ObjectId;

  @Prop({ required: true, uppercase: true })
  affiliateCodeUsed: string;

  @Prop({ type: Types.ObjectId, required: false, index: true })
  referredUserId?: Types.ObjectId;

  @Prop({ required: true })
  referredName: string;

  @Prop({ default: '' })
  referredEmail: string;

  @Prop({ enum: ['Student', 'School'], default: 'Student' })
  accountType: 'Student' | 'School';

  @Prop({ default: '' })
  schoolName: string;

  @Prop({
    enum: ['Registered', 'Pending Payment', 'Active Subscriber', 'Inactive', 'Cancelled'],
    default: 'Registered',
  })
  subscriptionStatus: 'Registered' | 'Pending Payment' | 'Active Subscriber' | 'Inactive' | 'Cancelled';

  @Prop({
    enum: ['Not Paid', 'Pending', 'Paid'],
    default: 'Not Paid',
  })
  paymentStatus: 'Not Paid' | 'Pending' | 'Paid';

  @Prop({
    enum: ['Not Earned', 'Pending', 'Approved', 'Paid', 'Reversed'],
    default: 'Not Earned',
  })
  commissionStatus: 'Not Earned' | 'Pending' | 'Approved' | 'Paid' | 'Reversed';

  @Prop({ default: 0 })
  totalPaymentsAmount: number;

  @Prop({ default: 0 })
  totalCommissionEarned: number;

  @Prop({ type: [ReferralPaymentEntry], default: [] })
  paymentHistory: ReferralPaymentEntry[];
}

export const AffiliateReferralSchema = SchemaFactory.createForClass(AffiliateReferral);
