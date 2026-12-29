// 共享的 Python 解释器探测与调用。
// 背景：Windows 上 `python3` 通常是 Microsoft Store 占位符（运行即失败），
// 真实解释器叫 `python`；Linux/CI 则通常只有 `python3`。所有构建相关脚本
// 统一经由此模块探测并调用，保证跨平台行为一致。
import { spawnSync } from 'node:child_process';

const candidates = process.platform === 'win32' ? ['python', 'python3'] : ['python3', 'python'];

const probePython = exe => {
  const probe = spawnSync(exe, ['--version'], { encoding: 'utf8' });
  return probe.status === 0 && /^Python 3\./m.test(`${probe.stdout}\n${probe.stderr}`);
};

let resolved = undefined;
// 返回可用的解释器命令名；探测结果在本进程内缓存。
export function resolvePython() {
  if (resolved === undefined) resolved = candidates.find(probePython) || null;
  return resolved;
}

export function pythonCandidates() {
  return [...candidates];
}

// 探测与执行均直接调用解释器，保留空参数及路径中的空格、&、% 等字符。
export function runPython(args, options = {}) {
  const python = resolvePython();
  if (!python) throw new Error(`未找到可用的 Python 3 解释器（已尝试：${candidates.join('、')}）。请安装 Python 3.12+`);
  return spawnSync(python, args, { stdio: 'inherit', ...options });
}

// 运行 Python 脚本，失败时抛出（含退出码与错误信息），避免调用方静默跳过。
export function runPythonOrThrow(args, options = {}) {
  const result = runPython(args, options);
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Python 脚本失败（退出码 ${result.status}）：${args.join(' ')}`);
  return result;
}
