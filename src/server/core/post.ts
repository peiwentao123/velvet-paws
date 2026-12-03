import { reddit } from '@devvit/web/server';
import {
  formatHeistNumber,
  getDailyHeist,
  getTodayDateKey,
  isValidDateKey,
} from '../../shared/engine';
import { setPostPinnedDate } from './storage';

export async function createDailyHeistPost(dateKey?: string) {
  const targetDateKey = dateKey && isValidDateKey(dateKey) ? dateKey : getTodayDateKey();
  const lv = getDailyHeist(targetDateKey);

  const post = await reddit.submitCustomPost({
    title: `VELVET PAWS No. ${formatHeistNumber(lv.heistNumber)} — "${lv.relicName}" (${lv.dateKey})`,
  });

  try {
    await setPostPinnedDate(post.id, lv.dateKey);
  } catch (error) {
    console.error(`Failed to pin post ${post.id} to date ${lv.dateKey}:`, error);
  }

  return post;
}
