import { defineConfig, PluginOption } from 'vite';
import react from '@vitejs/plugin-react';

declare const process: { cwd: () => string };

export default defineConfig(async () => {
  const plugins: PluginOption[] = [react()];

  // 仅在本地存在被 .gitignore 排除的 vite.local-studio.mjs 时自动挂载本地工坊文件插件
  try {
    const cwd = process.cwd().replace(/\\/g, '/');
    const prefix = cwd.startsWith('/') ? 'file://' : 'file:///';
    const localUrl = `${prefix}${cwd}/vite.local-studio.mjs`;
    const mod = await import(/* @vite-ignore */ localUrl);
    if (typeof mod.localStudioPlugin === 'function') {
      plugins.push(mod.localStudioPlugin());
    }
  } catch {
    // 公开版仓库不包含本地工坊插件，静默回退为纯前端配置
  }

  return { plugins };
});
