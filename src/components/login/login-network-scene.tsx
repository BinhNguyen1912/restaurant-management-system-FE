'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import type {
  CubicBezierCurve3,
  Group,
  MeshBasicMaterial,
  Object3D,
} from '@/components/login/three-types';

import { FLOW_WIRE_DURATION } from '@/components/login/login-flow-icons';
import {
  FLOW_NODE_LAYOUT,
  HUB_SCENE_RADIUS,
  NODE_RADIUS,
} from '@/components/login/login-flow-geometry';

type Vec3 = [number, number, number];

/** Màu dùng chung để lớp 3D và lớp DOM trông như một khối. */
const WIRE_COLOR = '#9fd0ae';
const SPARK_COLOR = '#ffc574';
const HUB_GLOW = '#fff6e4';

/**
 * Đường nối từ icon ngoài VÀO tâm, dạng cong nhẹ.
 *
 * Điểm điều khiển đặt lệch so với trung điểm: đường thẳng làm bố cục trông như bảng biểu chứ không
 * phải mạng lưới, mà mạng lưới mới là ý của thiết kế.
 */
function wireCurve(from: Vec3): CubicBezierCurve3 {
  const startPoint = new THREE.Vector3(...from);
  const center = new THREE.Vector3(0, 0, 0);
  /**
   * Cắt hai đầu theo bán kính icon/hub.
   *
   * Dây chạy tới đúng toạ độ tâm thì đầu dây bị icon che và trông như hở (điểm dừng nằm sau icon).
   * Cắt đúng bán kính thì dây chạm mép, và vẫn chạm khi icon nổi lên/xuống vài pixel vì khe hở chỉ
   * ~2–3 px.
   */
  const axis = center.clone().sub(startPoint).normalize();
  const start = startPoint
    .clone()
    .add(axis.clone().multiplyScalar(NODE_RADIUS));
  const end = center
    .clone()
    .add(axis.clone().multiplyScalar(-HUB_SCENE_RADIUS));
  const direction = end.clone().sub(start);
  const perpendicular = new THREE.Vector3(
    -direction.y,
    direction.x,
    0,
  ).normalize();
  const bend = perpendicular.multiplyScalar(direction.length() * 0.16);
  const c1 = start
    .clone()
    .add(direction.clone().multiplyScalar(0.35))
    .add(bend);
  const c2 = start
    .clone()
    .add(direction.clone().multiplyScalar(0.72))
    .add(bend);
  return new THREE.CubicBezierCurve3(start, c1, c2, end);
}

/** Dựng sẵn toàn bộ đối tượng three MỘT lần, không tạo lại mỗi khung hình (tránh GC làm giật). */
function buildScene() {
  const wires = FLOW_NODE_LAYOUT.map((node) => ({
    key: node.key,
    curve: wireCurve(node.position),
    duration: FLOW_WIRE_DURATION[node.key],
  }));

  const wireObjects = wires.map(({ curve }) => {
    const geometry = new THREE.BufferGeometry().setFromPoints(
      curve.getPoints(64),
    );
    return new THREE.Line(
      geometry,
      new THREE.LineBasicMaterial({
        color: WIRE_COLOR,
        transparent: true,
        opacity: 0.5,
      }),
    );
  });

  /** 2 mũi tên mỗi dây, lệch pha 0.5 để không "nối đuôi" nhau. */
  const sparkObjects = wires.flatMap(({ curve, duration }) =>
    [0, 0.5].map((phase) => {
      const material = new THREE.MeshBasicMaterial({
        color: SPARK_COLOR,
        transparent: true,
        opacity: 1,
      });
      const mesh = new THREE.Mesh(
        new THREE.ConeGeometry(0.055, 0.16, 8),
        material,
      );
      return { object: mesh, curve, duration, phase, material };
    }),
  );

  const hub = new THREE.Group();
  const glowMaterial = new THREE.MeshBasicMaterial({
    color: HUB_GLOW,
    transparent: true,
    opacity: 0.18,
  });
  /**
   * Quầng + vòng sáng của hub, suy từ kích thước DOM của hub để luôn khớp.
   *
   * Đặt tỉ lệ theo `HUB_SCENE_RADIUS` chứ không viết số tuyệt đối: đổi kích thước hub ở một chỗ là
   * cảnh tự theo, không phải đi tìm từng bán kính đã hard-code.
   */
  hub.add(
    new THREE.Mesh(
      new THREE.CircleGeometry(HUB_SCENE_RADIUS, 64),
      glowMaterial,
    ),
  );
  const ringMaterial = new THREE.MeshBasicMaterial({
    color: SPARK_COLOR,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
  });
  hub.add(
    new THREE.Mesh(
      new THREE.RingGeometry(HUB_SCENE_RADIUS * 0.9, HUB_SCENE_RADIUS, 64),
      ringMaterial,
    ),
  );

  /**
   * KHÔNG vẽ "neo" hình tròn cho từng icon.
   *
   * Đã thử và phải bỏ: icon là DOM và nó nổi lên/xuống theo CSS, còn neo WebGL đứng yên, nên mỗi
   * icon có thêm một đốm tròn lệch phía sau — nhìn như bóng ma. Dây đã dừng đúng vị trí icon nên
   * không cần neo.
   */
  return { wires, wireObjects, sparkObjects, hub };
}

/**
 * Toàn bộ mạng lưới vẽ trong MỘT component để dùng chung một `useFrame`.
 *
 * Vì sao không mỗi phần tử một hook: 8 icon + 14 mũi tên là 22 vòng đăng ký mỗi khung hình. Gom lại
 * còn 1 vòng, và quan trọng hơn là mọi chuyển động dùng CHUNG một `delta`, nên icon và mũi tên
 * không lệch pha khi FPS dao động.
 */
function FlowNetwork({ reducedMotion }: { reducedMotion: boolean }) {
  const { size } = useThree();
  const scene = useMemo(buildScene, []);
  const groupRef = useRef<Group | null>(null);
  const elapsed = useRef(0);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    // Kẹp delta: tab vừa được focus lại trả delta rất lớn, làm mũi tên nhảy cóc một đoạn dài.
    const step = Math.min(delta, 0.05);
    elapsed.current += step;
    const time = elapsed.current;

    const group = groupRef.current;
    if (group) {
      // Nghiêng nhẹ cả khối: có phối cảnh nhưng KHÔNG xoay liên tục (icon sẽ nhoè, không đọc được).
      group.rotation.y = Math.sin(time * 0.22) * 0.035;
      group.rotation.x = -0.12 + Math.sin(time * 0.18) * 0.015;
    }

    // Hub "thở" rất nhẹ
    scene.hub.scale.setScalar(1 + Math.sin(time * 1.1) * 0.018);

    /*
     * Icon nổi/nghiêng do CSS (`.login-flow-node`), KHÔNG phải ở đây.
     *
     * Vì sao tách: icon là DOM; nếu để three điều khiển thì phải chiếu vị trí 3D sang toạ độ DOM
     * mỗi khung hình (đắt, và trễ một khung so với CSS). CSS chạy trên compositor nên mượt hơn và
     * không tốn main thread.
     */

    // Mũi tên chạy từ ngoài VÀO tâm theo tham số của chính đường cong
    scene.sparkObjects.forEach((spark) => {
      const progress = (((time / spark.duration + spark.phase) % 1) + 1) % 1;
      spark.object.position.copy(spark.curve.getPoint(progress));
      const tangent = spark.curve.getTangent(progress);
      // Xoay mũi tên theo tiếp tuyến để nó luôn chỉ VÀO tâm
      spark.object.rotation.z = Math.atan2(tangent.y, tangent.x) - Math.PI / 2;
      // Mờ dần ở cuối hành trình để không "đâm" vào hub
      spark.material.opacity = progress > 0.88 ? (1 - progress) / 0.12 : 1;
    });
  });

  // Canvas hẹp thì thu nhỏ để mạng lưới không tràn; tính theo bề rộng thật.
  const scale = Math.min(1, Math.max(0.62, size.width / 620));

  return (
    <group
      ref={(element: Group | null) => {
        groupRef.current = element;
      }}
      scale={scale}
    >
      {scene.wireObjects.map((object, index) => (
        <primitive
          key={`wire-${scene.wires[index].key}`}
          object={object as Object3D}
        />
      ))}
      {scene.sparkObjects.map((spark, index) => (
        <primitive key={`spark-${index}`} object={spark.object as Object3D} />
      ))}
      <primitive object={scene.hub as Object3D} />
    </group>
  );
}

export type LoginNetworkProps = {
  /** Bật khi người dùng chọn giảm chuyển động hoặc WebGL không dùng được */
  reducedMotion: boolean;
  onReady: () => void;
};

/**
 * Lớp cảnh 3D của mạng lưới: dây, mũi tên và quầng sáng.
 *
 * Icon do lớp DOM phủ lên (xem `login-network.tsx`) chứ KHÔNG dùng ảnh làm texture WebGL: texture
 * từ CDN cần CORS `anonymous`, và một lần CDN đổi header là mất toàn bộ icon mà không có lỗi rõ
 * ràng. DOM thì luôn hiện, sắc nét ở mọi DPI, và dùng lại đúng file SVG của thiết kế.
 */
export default function LoginNetworkScene({
  reducedMotion,
  onReady,
}: LoginNetworkProps) {
  return (
    <Canvas
      // Màn hình 3x mà render full là 9 lần số pixel cho một minh hoạ trang trí.
      dpr={[1, 1.75]}
      onCreated={onReady}
      camera={{ position: [0, 0, 7.2], fov: 42 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'low-power' }}
      // Giảm chuyển động thì chỉ vẽ một khung hình, không chạy vòng lặp.
      frameloop={reducedMotion ? 'demand' : 'always'}
      style={{ position: 'absolute', inset: 0 }}
    >
      <FlowNetwork reducedMotion={reducedMotion} />
    </Canvas>
  );
}

/** Kiểu material được export để test/kiểm tra kiểu dùng lại, tránh `any` rải rác. */
export type SparkMaterial = MeshBasicMaterial;
