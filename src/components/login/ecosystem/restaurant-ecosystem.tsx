'use client'

import { useState } from 'react'

import {
  ECOSYSTEM_MODULES,
  WORKFLOW,
  type EcosystemModuleKey,
} from '@/components/login/ecosystem/ecosystem-config'
import { EcosystemConnections } from '@/components/login/ecosystem/ecosystem-connections'
import { useEcosystemWorkflow } from '@/components/login/ecosystem/use-ecosystem-workflow'
import { useParallax } from '@/components/login/ecosystem/use-parallax'
import '@/components/login/ecosystem/ecosystem-motion.css'

/**
 * Biểu tượng khối trung tâm: kiến trúc nhà hàng gọn, cân đối, không tràn khung.
 */
function CenterHubGlyph() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-11 w-11 lg:h-12 lg:w-12"
      role="img"
      aria-label="Trung tâm vận hành nhà hàng Qrder"
    >
      <path
        d="M14 25 L20 15 H44 L50 25 Z"
        fill="#F4C98E"
        fillOpacity="0.92"
        stroke="#0E3526"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path
        d="M14 25 C14 28.5 19.5 29 22.5 25.8 C25.5 29 30 29 32 25.8 C34 29 38.5 29 41.5 25.8 C44.5 29 50 28.5 50 25"
        fill="#FBF1E2"
        stroke="#0E3526"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect
        x="18"
        y="28"
        width="28"
        height="21"
        rx="2.5"
        fill="#FBF1E2"
        stroke="#0E3526"
        strokeWidth="1.8"
      />
      <rect
        x="27.5"
        y="35"
        width="9"
        height="14"
        rx="1.5"
        fill="#1B5640"
        stroke="#0E3526"
        strokeWidth="1.5"
      />
      <rect x="21" y="33" width="4.5" height="5.5" rx="1" fill="#78B48A" opacity="0.85" />
      <rect x="38.5" y="33" width="4.5" height="5.5" rx="1" fill="#78B48A" opacity="0.85" />
      <path d="M12 49 H52" stroke="#F4C98E" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

/**
 * Hệ sinh thái trung tâm + 8 icon chức năng xung quanh với lưới và đồ thị dòng chảy hướng vào tâm.
 */
export function RestaurantEcosystem({ className }: { className?: string }) {
  const [hovered, setHovered] = useState<EcosystemModuleKey | null>(null)
  const { active, visited } = useEcosystemWorkflow({ enabled: !hovered })
  const frameRef = useParallax<HTMLDivElement>({ strength: 1 })

  const activeKey = hovered ?? active
  const visitedKeys = hovered ? WORKFLOW.slice(0, WORKFLOW.indexOf(hovered) + 1) : visited
  const spotlightModule = ECOSYSTEM_MODULES.find((m) => m.key === hovered)

  return (
    <div className={`flex w-full flex-col items-center justify-center ${className ?? ''}`}>
      <div
        ref={frameRef}
        data-testid="login-ecosystem"
        className="relative aspect-square w-[min(100%,48svh,460px)] lg:w-[min(100%,74svh,560px)]"
      >
        <div
          aria-hidden
          className="eco-aura pointer-events-none absolute left-1/2 top-1/2 h-[66%] w-[66%] -translate-x-1/2 -translate-y-1/2 rounded-full"
        />

        <EcosystemConnections active={activeKey} visited={visitedKeys} />

        {/* Khối trung tâm */}
        <div
          className="eco-parallax-far absolute z-20 -translate-x-1/2 -translate-y-1/2"
          style={{ left: '50%', top: '50%' }}
        >
          <div className="eco-enter relative flex items-center justify-center">
            <span
              aria-hidden
              className="eco-hub-ripple pointer-events-none absolute h-[116px] w-[116px] rounded-[30px] border border-[#F4C98E]/35 lg:h-[132px] lg:w-[132px]"
            />
            <span
              aria-hidden
              className="eco-hub-ripple-delayed pointer-events-none absolute h-[116px] w-[116px] rounded-[30px] border border-[#9FD0AE]/25 lg:h-[132px] lg:w-[132px]"
            />

            <div className="eco-breathe relative flex h-[108px] w-[108px] flex-col items-center justify-center rounded-[26px] border border-[#F4C98E]/55 bg-gradient-to-br from-[#1d5b44] via-[#134230] to-[#0b2b1f] shadow-[0_22px_52px_rgba(3,20,14,0.62),0_0_38px_rgba(244,201,142,0.16)] ring-1 ring-inset ring-white/15 lg:h-[122px] lg:w-[122px] lg:rounded-[30px]">
              <CenterHubGlyph />
              <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-[#09241a]/80 px-2.5 py-0.5 text-[10.5px] font-semibold tracking-wide text-[#FBF1E2] ring-1 ring-[#F4C98E]/30">
                <span className="h-1.5 w-1.5 rounded-full bg-[#4ade80]" />
                Trung tâm
              </span>
            </div>
          </div>
        </div>

        {/* 8 icon chức năng xung quanh */}
        {ECOSYSTEM_MODULES.map((module, index) => {
          const { Icon } = module
          const isActive = activeKey === module.key
          const isDimmed = Boolean(activeKey) && !isActive

          return (
            <div
              key={module.key}
              className="eco-parallax-near absolute z-30 -translate-x-1/2 -translate-y-1/2"
              style={{ left: `${module.left}%`, top: `${module.top}%` }}
              onPointerEnter={() => setHovered(module.key)}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => setHovered(module.key)}
              onBlur={() => setHovered(null)}
              tabIndex={0}
              role="img"
              aria-label={`${module.label}. ${module.description}`}
            >
              <div
                className="eco-module eco-enter group relative flex cursor-pointer flex-col items-center focus-visible:outline-none"
                data-active={isActive}
                data-dimmed={isDimmed}
                style={{
                  animationDelay: `${100 + index * 65}ms`,
                  ['--float-amp' as string]: '2.5px',
                  ['--float-duration' as string]: `${5.4 + index * 0.35}s`,
                  ['--float-delay' as string]: `${module.floatDelay}s`,
                }}
              >
                <div className="eco-float">
                  <div
                    className={[
                      'grid h-[50px] w-[50px] place-items-center rounded-2xl border backdrop-blur-md transition-all duration-300 lg:h-[56px] lg:w-[56px]',
                      'group-focus-visible:ring-2 group-focus-visible:ring-[#F4C98E]',
                      isActive
                        ? 'border-[#F4C98E]/80 bg-[#1d5b44]/95 text-[#F4C98E] shadow-[0_12px_28px_rgba(3,20,14,0.5),0_0_20px_rgba(244,201,142,0.22)]'
                        : 'border-[#9FD0AE]/25 bg-[#123f2e]/90 text-[#EAF3EC] shadow-[0_10px_24px_rgba(3,20,14,0.42)] hover:border-[#F4C98E]/55',
                    ].join(' ')}
                  >
                    <Icon className="h-5 w-5 stroke-[1.85] lg:h-[22px] lg:w-[22px]" aria-hidden />
                  </div>
                </div>

                <span
                  className={[
                    'eco-label pointer-events-none absolute top-full mt-2 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-[0.01em] backdrop-blur-sm',
                    isActive
                      ? 'border-[#F4C98E]/40 bg-[#0c2e21]/95 text-[#FFF6E3]'
                      : 'border-white/10 bg-[#0b2a1e]/85 text-[#CBE0D2]',
                  ].join(' ')}
                >
                  {module.label}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* Dòng mô tả gọn bên dưới khi người dùng rê chuột/focus vào một chức năng */}
      <div className="mt-3 flex min-h-[30px] items-center justify-center px-4">
        <p
          className={[
            'rounded-full border border-[#F4C98E]/25 bg-[#09261b]/75 px-3.5 py-1 text-center text-xs text-[#E4EFE8] backdrop-blur-sm transition-opacity duration-200',
            spotlightModule ? 'opacity-100' : 'pointer-events-none opacity-0',
          ].join(' ')}
        >
          {spotlightModule ? (
            <>
              <span className="font-semibold text-[#F4C98E]">{spotlightModule.label}:</span>{' '}
              {spotlightModule.description}
            </>
          ) : (
            '\u00A0'
          )}
        </p>
      </div>
    </div>
  )
}
