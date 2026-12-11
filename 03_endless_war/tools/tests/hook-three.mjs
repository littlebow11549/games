// node 測試用的解析鉤子：把裸模組名 'three' 對到 vendor/three（瀏覽器端由 import map 處理）。
export async function resolve(specifier, context, next) {
  if (specifier === 'three') return { url: new URL('../../vendor/three/three.module.min.js', import.meta.url).href, shortCircuit: true };
  return next(specifier, context);
}
