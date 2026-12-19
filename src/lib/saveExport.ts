/** 用户可选保存位置的导出：优先弹浏览器“另存为”（File System Access API），否则回退本地默认目录 */
type SavePickerWindow = Window & {
  showSaveFilePicker?: (options?: { suggestedName?: string }) => Promise<{
    name: string;
    createWritable: () => Promise<{
      write: (data: Blob) => Promise<void>;
      close: () => Promise<void>;
    }>;
  }>;
};

export async function saveExportToDisk(filename: string, blob: Blob): Promise<string> {
  // 1) Chromium / Edge：让用户在“另存为”对话框里自选位置
  const pickerWindow = window as unknown as SavePickerWindow;
  if (typeof pickerWindow.showSaveFilePicker === 'function') {
    try {
      const handle = await pickerWindow.showSaveFilePicker({ suggestedName: filename });
      const writable = await handle.createWritable();
      await writable.write(blob);
      await writable.close();
      return handle.name || filename;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new Error('已取消导出');
      }
      // 选择器不可用（被策略禁用或权限被拒）时，回退到默认导出目录
    }
  }

  // 2) 回退：写入默认导出目录 E:\bei\exports（本地服务）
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
