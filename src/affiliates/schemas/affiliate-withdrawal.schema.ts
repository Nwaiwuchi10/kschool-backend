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
    enum: ['Pending', 'Processing', 'Paid', 'Rejected'],
    default: 'Pending',
  })
  status: 'Pending' | 'Processing' | 'Paid' | 'Rejected';

  @Prop({ default: '' })
  adminNote?: string;

  @Prop()
  processedAt?: Date;
}

export const AffiliateWithdrawalSchema = SchemaFactory.createForClass(AffiliateWithdrawal);
