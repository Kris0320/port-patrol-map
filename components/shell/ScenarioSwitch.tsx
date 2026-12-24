'use client'

import { Segmented } from '@/components/ui'
import { demoLocked } from '@/lib/rules'
import { useStore } from '@/lib/store'

/** In the top bar on wide screens, at the start of the chat on phones. */
export function ScenarioSwitch() {
  const { state, dispatch } = useStore()
  const locked = demoLocked(state)
  return (
    <Segmented
      demo
      label="演示场景"
      value={state.scenario}
      disabled={locked}
      title={locked ? '正在处理途中离线，等这次任务完成或结束后才能切换' : undefined}
      options={[{ value: 'normal', label: '正常执行' }, { value: 'offline', label: '途中离线' }]}
      onChange={(value) => dispatch({ type: 'setScenario', scenario: value })}
    />
  )
}
