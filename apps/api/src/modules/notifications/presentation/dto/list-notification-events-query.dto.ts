import { z } from 'zod';
import { pageFieldsSchema } from '../../../../common/pagination/page-query';

export class ListNotificationEventsQueryDto {
  static schema = z.object({
    cursor: pageFieldsSchema.cursor,
    limit: pageFieldsSchema.limit,
  });

  cursor?: string;
  limit?: number;
}
