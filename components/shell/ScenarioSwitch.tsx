'use client'

import { Segmented } from '@/components/ui'
import { useStore } from '@/lib/store'

/** In the top bar on wide screens, at the start of the chat on phones. */
export function ScenarioSwitch() {
  const { state, dispatch } = useStore()
  return (
    <Segmented
      demo
      label="演示场景"
      value={state.scenario}
      disabled={!!state.dropped}
      options={[{ value: 'normal', label: '正常执行' }, { value: 'offline', label: '途中离线' }]}
      onChange={(value) => dispatch({ type: 'setScenario', scenario: value })}
    />
  )
}
