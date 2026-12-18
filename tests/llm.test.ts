import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LLMConfig } from '../server/lib/llm';
import { callChatJSON, LLMError } from '../server/lib/llm';

const config: LLMConfig = {
  apiKey: 'test-key',
  baseUrl: 'https://api.deepseek.com',
  model: 'test-model',
  source: 'server',
};

function jsonResponse(content: string): Response {
  return {
    ok: true,
    status: 200,
    json: async () => ({ choices: [{ message: { content } }] }),
  } as unknown as Response;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('callChatJSON 结构化输出自修复', () => {
  it('首次即合法 JSON：只请求一次', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse('{"ok":true}'));
    vi.stubGlobal('fetch', fetchMock);

    const result = await callChatJSON<{ ok: boolean }>(config, { system: 's', user: 'u' });
    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('首次非法、第二次合法：重试成功且 user 追加错误提示', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse('not json'))
      .mockResolvedValueOnce(jsonResponse('{"ok":true}'));
    vi.stubGlobal('fetch', fetchMock);

    const result = await callChatJSON<{ ok: boolean }>(config, { system: 's', user: '原始问题' });
    expect(result).toEqual({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);

    const secondBody = JSON.parse((fetchMock.mock.calls[1][1] as RequestInit).body as string) as {
      messages: Array<{ role: string; content: string }>;
    };
    const secondUser = secondBody.messages.find((message) => message.role === 'user')?.content ?? '';
    expect(secondUser).toContain('原始问题');
    expect(secondUser).toContain('你上次输出不是合法 JSON');
  });

  it('三次都非法：抛 LLMError(INVALID_JSON)，请求恰好 3 次', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse('still not json'));
    vi.stubGlobal('fetch', fetchMock);

    let thrown: unknown;
    try {
      await callChatJSON(config, { system: 's', user: 'u' });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(LLMError);
    expect((thrown as LLMError).code).toBe('INVALID_JSON');
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
