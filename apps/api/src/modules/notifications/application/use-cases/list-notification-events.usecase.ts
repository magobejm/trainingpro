import { Inject, Injectable } from '@nestjs/common';
import type { AuthContext } from '../../../../common/auth-context/auth-context';
import { withNextCursor } from '../../../../common/pagination/page-query';
import {
  NOTIFICATIONS_REPOSITORY,
  type ListNotificationEventsQuery,
  type NotificationsRepositoryPort,
} from '../../domain/notifications.repository.port';

@Injectable()
export class ListNotificationEventsUseCase {
  constructor(
    @Inject(NOTIFICATIONS_REPOSITORY)
    private readonly repository: NotificationsRepositoryPort,
  ) {}

  async execute(context: AuthContext, query: ListNotificationEventsQuery) {
    const page = await this.repository.listEventsForCoach(context, {
      cursor: query.cursor,
      limit: query.limit ?? 20,
    });
    return withNextCursor({ data: page.items }, page.nextCursor ?? null);
  }
}
