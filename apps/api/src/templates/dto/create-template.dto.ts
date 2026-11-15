import { Prisma } from '@prisma/client';

export class CreateTemplateDto {
  slug: string;
  name: string;
  description?: string;
  data: Prisma.InputJsonValue;
  version?: number;
}
