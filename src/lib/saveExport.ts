/** 把导出文件通过本地服务写入磁盘（默认 E:\bei\exports），避免浏览器下载目录污染 C 盘 */
export async function saveExportToDisk(filename: string, blob: Blob): Promise<string> {
  const dataBase64 = await blobToBase64(blob);
  const response = await fetch('/api/export/file', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, dataBase64 }),
  });
  const json = (await response.json().catch(() => null)) as { ok?: boolean; path?: string; error?: string } | null;
  if (!response.ok || !json?.ok || !json.path) {
    throw new Error(json?.error || `保存失败（${response.status}）`);
  }
  return json.path;
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      resolve(result.slice(result.indexOf(',') + 1));
    };
    reader.onerror = () => reject(reader.error ?? new Error('读取文件失败'));
    reader.readAsDataURL(blob);
  });
}

export function sanitizeExportName(name: string, fallback = '分析结果'): string {
  return (name || fallback).replace(/[\\/:*?"<>|]+/g, '_').trim().slice(0, 80) || fallback;
}
