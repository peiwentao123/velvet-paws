import { Hono } from 'hono';
import type { OnAppInstallRequest, TriggerResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { createDailyHeistPost } from '../core/post';

export const triggers = new Hono();

triggers.post('/on-app-install', async (c) => {
  try {
    const input = await c.req.json<OnAppInstallRequest>();
    const post = await createDailyHeistPost();

    return c.json<TriggerResponse>(
      {
        status: 'success',
        message: `VELVET PAWS heist post created in r/${context.subredditName ?? 'unknown'} with id ${post.id} (trigger: ${input.type})`,
      },
      200
    );
  } catch (error) {
    console.error('Error creating initial VELVET PAWS post on install:', error);
    return c.json<TriggerResponse>(
      {
        status: 'error',
        message: 'Failed to publish initial VELVET PAWS heist post.',
      },
      400
    );
  }
});
