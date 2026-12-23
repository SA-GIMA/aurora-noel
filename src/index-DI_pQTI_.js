// 说明：原站这个文件是完整的 React 应用（顶层就会 createRoot 挂载 #root），
// 直接 import 会崩溃。world.js 只需要它导出的种子随机数函数（mulberry32），
// 此处提供等价实现，签名与原版一致。
export function r(seed) {
  return () => {
    seed |= 0;
    seed = seed + 1831565813 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
