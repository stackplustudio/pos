import { MessageType } from '@prisma/client';

export class CreateWhatsAppMessageDto {
  toPhone: string;
  type: MessageType;
  body: string;
  orderId?: string;
}

export class SendReceiptDto {
  orderId: string;
  toPhone: string;
}

export class UpdateWhatsAppSettingsDto {
  waReportEnabled?: boolean;
  waReportHour?: number;
  ownerWaPhone?: string;
}
