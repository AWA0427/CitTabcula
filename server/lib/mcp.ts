import type { AnalysisResult } from '../../shared/types';
import { searchBenchmarks } from './rag';
import { numberAppearsInText, parseNumber } from './text';

/**
 * 轻量 MCP Server（JSON-RPC 2.0 over HTTP POST /api/mcp）
 *
 * 只暴露 3 个只读工具，方便外部 Agent/评委脚本直接调用证据链能力；
 * 不写数据、不触发分析，所有结果都来自本进程内的 RAG / 校验器 / 分析缓存
 */
export const MCP_SERVER_INFO = { name: 'CitTabcula MCP', version: '1.0.0' };
export const MCP_PROTOCOL_VERSION = '2024-11-05';

export const MCP_TOOLS = [
  {
    name: 'search_benchmark',
    description: '按关键词检索内置行业基准库（BM25），返回最相关的基准片段',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: '检索关键词，例如：消费品 库存周转' },
        limit: { type: 'number', description: '返回条数上限，默认 3，最多 10' },
      },
      required: ['query'],
    },
  },
  {
    name: 'verify_numeric_claim',
    description: '确定性校验：引文是否逐字出现在原文中、数值是否出现在引文中',
    inputSchema: {
      type: 'object',
      properties: {
        value: { type: 'number', description: '待校验的数值' },
        quote: { type: 'string', description: '声称来自原文的引文片段' },
        text: { type: 'string', description: '原始材料全文' },
      },
      required: ['value', 'quote', 'text'],
    },
  },
  {
    name: 'get_analysis',
    description: '按 analysisId 读取服务端缓存的分析结果',
    inputSchema: {
      type: 'object',
      properties: {
        analysisId: { type: 'string', description: '分析结果 id，例如 analysis-xxxx' },
      },
      required: ['analysisId'],
    },
  },
] as const;

type JsonRpcId = string | number | null;

export interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: JsonRpcId;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

export interface McpDeps {
  getAnalysis: (analysisId: string) => AnalysisResult | undefined;
}

function rpcError(id: JsonRpcId, code: number, message: string, data?: unknown): JsonRpcResponse {
  return { jsonrpc: '2.0', id, error: data === undefined ? { code, message } : { code, message, data } };
}

function textResult(payload: unknown, isError = false): unknown {
  return {
    content: [{ type: 'text', text: typeof payload === 'string' ? payload : JSON.stringify(payload) }],
    ...(isError ? { isError: true } : {}),
  };
}

function callTool(name: string, rawArgs: unknown, deps: McpDeps): { result?: unknown; error?: { code: number; message: string } } {
  const args = (rawArgs && typeof rawArgs === 'object' ? rawArgs : {}) as Record<string, unknown>;

  if (name === 'search_benchmark') {
    const query = typeof args.query === 'string' ? args.query.trim() : '';
    if (!query) return { error: { code: -32602, message: '缺少参数 query' } };
    const requested = typeof args.limit === 'number' && Number.isFinite(args.limit) ? Math.floor(args.limit) : 3;
    const limit = Math.min(10, Math.max(1, requested));
    return { result: textResult(searchBenchmarks(query, limit)) };
  }

  if (name === 'verify_numeric_claim') {
    const quote = typeof args.quote === 'string' ? args.quote : '';
    const text = typeof args.text === 'string' ? args.text : '';
    const value = parseNumber(args.value as string | number | null | undefined);
    if (!quote || !text) return { error: { code: -32602, message: '缺少参数 quote 或 text' } };
    if (value === null) return { error: { code: -32602, message: '参数 value 不是有效数值' } };
    const quoteFound = text.includes(quote);
    const valueFound = numberAppearsInText(value, quote);
    return {
      result: textResult({
        value,
        quoteFound,
        valueFound,
        verified: quoteFound && valueFound,
      }),
    };
  }

  if (name === 'get_analysis') {
    const analysisId = typeof args.analysisId === 'string' ? args.analysisId.trim() : '';
    if (!analysisId) return { error: { code: -32602, message: '缺少参数 analysisId' } };
    const analysis = deps.getAnalysis(analysisId);
    if (!analysis) return { result: textResult(`未找到缓存的分析结果：${analysisId}（可能已过期或服务已重启）`, true) };
    return { result: textResult(analysis) };
  }

  return { error: { code: -32602, message: `未知工具：${name}` } };
}

/**
 * 处理单条 JSON-RPC 2.0 消息；返回 null 表示这是通知（notification），无需响应体
 */
export function handleMcpMessage(message: unknown, deps: McpDeps): JsonRpcResponse | null {
  if (!message || typeof message !== 'object' || Array.isArray(message)) {
    return rpcError(null, -32600, 'Invalid Request');
  }
  const record = message as Record<string, unknown>;
  const hasId = Object.prototype.hasOwnProperty.call(record, 'id');
  const id: JsonRpcId = typeof record.id === 'string' || typeof record.id === 'number' ? record.id : null;
  const method = record.method;
  if (record.jsonrpc !== '2.0' || typeof method !== 'string') {
    return rpcError(id, -32600, 'Invalid Request');
  }
  const params = (record.params && typeof record.params === 'object' ? record.params : {}) as Record<string, unknown>;

  // 通知（如 notifications/initialized）不需要响应
  if (!hasId) return null;

  if (method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: MCP_PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: MCP_SERVER_INFO,
      },
    };
  }

  if (method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } };
  }

  if (method === 'tools/call') {
    const name = typeof params.name === 'string' ? params.name : '';
    if (!name) return rpcError(id, -32602, '缺少工具名 name');
    const outcome = callTool(name, params.arguments, deps);
    if (outcome.error) return rpcError(id, outcome.error.code, outcome.error.message);
    return { jsonrpc: '2.0', id, result: outcome.result };
  }

  return rpcError(id, -32601, `Method not found: ${method}`);
}