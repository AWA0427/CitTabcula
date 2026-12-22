import type { Express, Request, Response } from 'express';
import { getAuditLog, verifyAuditChain } from '../lib/audit';
import { currentUser } from '../lib/auth';
import { rateLimit } from '../lib/rateLimit';

/**
 * 只读系统路由：健康检查、能力配置、审计日志
 *
 * 从 index.ts 抽出后路径、响应与限流行为保持完全一致
 */
export function registerSystemRoutes(app: Express): void {
  app.get('/api/health', (_req: Request, res: Response) => {
    const hasServerKey = Boolean(process.env.DEEPSEEK_API_KEY?.trim());
    res.json({
      status: 'ok',
      time: new Date().toISOString(),
      demoMode: process.env.DEMO_MODE !== 'false' || !hasServerKey,
      model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
      uptime: Math.round(process.uptime()),
    });
  });

  app.get('/api/config', (_req: Request, res: Response) => {
    const hasServerKey = Boolean(process.env.DEEPSEEK_API_KEY?.trim());
    const allowClientKey = process.env.ALLOW_CLIENT_KEY !== 'false';
    // 视觉多模态为预留能力：当前代码不接受 PDF / 图片，也不调用任何视觉模型（配置 VISION_* 也不生效）
    const llmReady = hasServerKey || allowClientKey;
    res.json({
      demoMode: process.env.DEMO_MODE !== 'false' || !llmReady,
      allowClientKey,
      model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
      capabilities: {
        streaming: true,
        functionCalling: true,
        llm: llmReady,
        rag: true,
        vision: false,
        critic: llmReady,
        repair: llmReady,
      },
    });
  });

  app.get('/api/audit-log', rateLimit('audit-log', 30), (req: Request, res: Response) => {
    // 审计记录包含分析 refId 等元数据，仅登录用户可见，避免未授权读取
    if (!currentUser(req)) {
      res.status(401).json({ error: '请先登录后查看审计日志' });
      return;
    }
    res.json({ records: getAuditLog(), verification: verifyAuditChain() });
  });
}