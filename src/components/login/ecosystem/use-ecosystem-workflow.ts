'use client'

import { useEffect, useRef, useState } from 'react'

import {
  WORKFLOW,
  WORKFLOW_DURATION,
  WORKFLOW_GAP,
  type EcosystemModuleKey,
} from '@/components/login/ecosystem/ecosystem-config'

/**
 * Điều khiển luồng nghiệp vụ của hệ sinh thái.
 *
 * Vì sao KHÔNG dùng `framer-motion` cho phần này: luồng cần một "con trỏ thời gian" dùng chung cho
 * nhiều thành phần (module nào đang sáng, đường nào đang vẽ). Nếu mỗi module tự chạy một animation với
 * `delay` riêng thì chúng trôi khỏi nhau sau vài vòng — đúng lỗi "nhiều animation chạy chồng chéo" mà
 * spec cảnh báo. Ở đây chỉ có MỘT vòng lặp, và mọi thứ đọc từ nó.
 *
 * Chỉ dùng `setInterval` ở nhịp 260ms: đủ mượt cho việc nhấn module (scale + opacity do CSS transition
 * lo), và không đánh thức main thread mỗi frame. Việc chạy mượt của hình nổi là CSS, của đường vẽ là
 * `stroke-dashoffset` + transition — không phải React re-render liên tục.
 */
export function useEcosystemWorkflow({ enabled = true }: { enabled?: boolean } = {}) {
  /** module đang được nhấn; `null` = đang nghỉ giữa hai luồng */
  const [active, setActive] = useState<EcosystemModuleKey | null>(null)
  /** số vòng đã chạy — dùng làm key cho hiệu ứng vẽ lại đường */
  const [cycle, setCycle] = useState(0)
  /** module đã đi qua trong vòng hiện tại (để đường nối sáng dần theo đúng thứ tự) */
  const [visited, setVisited] = useState<EcosystemModuleKey[]>([])
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!enabled) {
      setActive(null)
      setVisited([])
      return
    }

    let cancelled = false
    let index = 0;

    const step = () => {
      if (cancelled) return
      if (index >= WORKFLOW.length) {
        // hết một vòng: nghỉ rồi mới chạy lại, để mắt không bị "quét" liên tục
        setActive(null)
        setVisited([])
        setCycle((value) => value + 1)
        index = 0
        timer.current = setTimeout(step, WORKFLOW_GAP * 1000)
        return
      }
      const key = WORKFLOW[index]
      setActive(key)
      setVisited((current) => [...current, key])
      index += 1
      timer.current = setTimeout(step, (WORKFLOW_DURATION * 1000) / WORKFLOW.length)
    }

    // trễ một nhịp trước khi bắt đầu để entrance animation kịp xong
    timer.current = setTimeout(step, 1600)

    return () => {
      cancelled = true
      if (timer.current) clearTimeout(timer.current)
    }
  }, [enabled])

  return { active, visited, cycle }
}
