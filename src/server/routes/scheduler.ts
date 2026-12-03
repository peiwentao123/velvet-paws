import { Hono } from 'hono';
import type { TaskRequest, TaskResponse } from '@devvit/web/server';
import { getTodayDateKey } from '../../shared/engine';
import { createDailyHeistPost } from '../core/post';

export const scheduler = new Hono();

scheduler.post('/daily-post', async (c) => {
  try {
    await c.req.json<TaskRequest>();
    const todayDateKey = getTodayDateKey();
    const post = await createDailyHeistPost(todayDateKey);
    console.log(`Scheduled VELVET PAWS heist published for ${todayDateKey}: ${post.id}`);
    return c.json<TaskResponse>({ status: 'ok' }, 200);
  } catch (error) {
    console.error('Daily VELVET PAWS heist scheduler failed:', error);
    return c.json<TaskResponse>({ status: 'error' }, 500);
  }
});
