/**
 * Re-export type của three từ entrypoint có khai báo ĐẦY ĐỦ.
 *
 * Vì sao cần file này: `import * as THREE from 'three'` trong file `.tsx` được TypeScript phân giải
 * sang `@types/three/build/three.module.d.ts`, mà file đó chỉ `export * from "../src/Three.js"` —
 * với chế độ `moduleResolution: bundler` nó mất các lớp như `Group`, `Mesh`, `CubicBezierCurve3`
 * (đã kiểm: cùng một import trong `.ts` thì đủ, trong `.tsx` thì thiếu). Import type trực tiếp từ
 * `three/src/Three.js` thì đủ ở cả hai loại file.
 *
 * Chỉ chứa TYPE: giá trị runtime vẫn lấy từ `'three'` để không kéo thêm bản build thứ hai.
 */
export type {
  Group,
  Mesh,
  Object3D,
  BufferGeometry,
  CubicBezierCurve3,
  Vector3,
  Line,
  MeshBasicMaterial,
} from 'three/src/Three.js';
