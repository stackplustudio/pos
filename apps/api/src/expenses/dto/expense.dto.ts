import { ExpenseSource } from '@prisma/client';

export class CreateExpenseDto {
  category: string;
  amount: number;
  note?: string;
  spentAt: string;
  source?: ExpenseSource;
  recurringDay?: number;
}

export class UpdateExpenseDto {
  category?: string;
  amount?: number;
  note?: string;
  spentAt?: string;
}

export class ExpenseQueryDto {
  startDate?: string;
  endDate?: string;
  category?: string;
  page?: number;
  limit?: number;
}
