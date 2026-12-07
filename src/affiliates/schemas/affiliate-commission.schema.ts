import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AffiliateCommissionDocument = AffiliateCommission & Document;

@Schema({ timestamps: true })
export class AffiliateCommission {
  @Prop({ type: Types.ObjectId, ref: 'Affiliate', required: true, index: true })
  affiliate: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'AffiliateReferral', required: false })
  referral?: Types.ObjectId;

  @Prop({ required: true })
  referralId: string; // e.g. RF-1086

  @Prop({ required: true })
  referredName: string;

  @Prop({ required: false, unique: true, sparse: true })
  paymentReference?: string;

  @Prop({ required: true })
  transactionAmount: number;

  @Prop({ required: true })
  commissionRate: number;

  @Prop({ required: true })
  commissionEarned: number;

  @Prop({
    enum: ['Pending', 'Approved', 'Paid', 'Reversed'],
    default: 'Approved',
  })
  status: 'Pending' | 'Approved' | 'Paid' | 'Reversed';
}

export const AffiliateCommissionSchema = SchemaFactory.createForClass(AffiliateCommission);
