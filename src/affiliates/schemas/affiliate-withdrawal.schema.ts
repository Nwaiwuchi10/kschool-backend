import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AffiliateWithdrawalDocument = AffiliateWithdrawal & Document;

@Schema({ timestamps: true })
export class AffiliateWithdrawal {
  @Prop({ required: true, unique: true })
  reference: string; // e.g. WD-2026-0064

  @Prop({ type: Types.ObjectId, ref: 'Affiliate', required: true, index: true })
  affiliate: Types.ObjectId;

  @Prop({ required: true })
  amount: number;

  @Prop({ required: true })
  bankName: string;

  @Prop({ required: true })
  accountName: string;

  @Prop({ required: true })
  accountNumber: string;

  @Prop({
    enum: ['Pending', 'Approved', 'Processing', 'Paid', 'Rejected'],
    default: 'Pending',
  })
  status: 'Pending' | 'Approved' | 'Processing' | 'Paid' | 'Rejected';

  @Prop({ default: 'Manual Bank Transfer' })
  payoutMethod?: string;

  @Prop({ default: '' })
  paymentReference?: string;

  @Prop({ default: '' })
  adminNote?: string;

  @Prop()
  approvedAt?: Date;

  @Prop()
  processedAt?: Date;
}

export const AffiliateWithdrawalSchema = SchemaFactory.createForClass(AffiliateWithdrawal);
