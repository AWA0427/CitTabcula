import type { Request, Response } from 'express';

/**
 * 简单的内存限流：按端点分桶，足够防止评审期间的误触/恶意刷接口，不需要引入 Redis
 *
 * 独立成模块后，index.ts 与 routes/ 下的路由注册函数共用同一份分桶表
 */
const buckets = new Map<string, { count: number; resetAt: number }>();
const RATE_WINDOW_MS = 60_000;

export function rateLimit(name: string, limit: number) {
  return (req: Request, res: Response, next: () => void): void => {
    const key = `${name}:${req.ip || 'unknown'}`;
    const now = Date.now();
    let bucket = buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + RATE_WINDOW_MS };
      buckets.set(key, bucket);
    }
    bucket.count += 1;
    if (bucket.count > limit) {
      const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfter));
      res.status(429).json({ error: '请求过于频繁，请稍后再试' });
      return;
    }
    next();
  };
}