import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { createDailyHeistPost } from '../core/post';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  try {
    const post = await createDailyHeistPost();
    const subredditName = context.subredditName;

    if (subredditName) {
      return c.json<UiResponse>(
        {
          navigateTo: `https://reddit.com/r/${subredditName}/comments/${post.id}`,
        },
        200
      );
    }

    return c.json<UiResponse>(
      {
        showToast: 'Published tonight’s VELVET PAWS heist!',
      },
      200
    );
  } catch (error) {
    console.error('Error creating VELVET PAWS daily heist post:', error);
    return c.json<UiResponse>(
      {
        showToast: 'Failed to publish tonight’s VELVET PAWS heist.',
      },
      400
    );
  }
});
