import type { Device, Zone } from '@/types/schema'

/** Simulated data. World units are metres on a local grid. */
export const DEVICES: Device[] = [
  { id: 'A', name: '设备A', connection: 'online', battery: 80, batterySource: 'live', position: { x: 420, y: 592 } },
  { id: 'B', name: '设备B', connection: 'online', battery: 35, batterySource: 'live', position: { x: 590, y: 232 } },
  { id: 'C', name: '设备C', connection: 'offline', battery: 90, batterySource: 'last_reported', position: { x: 1130, y: 792 } },
]

export const ZONE: Zone = {
  id: 'zoneA',
  name: 'A区',
  polygon: [
    { x: 800, y: 222 },
    { x: 1150, y: 206 },
    { x: 1216, y: 270 },
    { x: 1206, y: 490 },
    { x: 816, y: 500 },
  ],
}

export const SAMPLE_REQUEST = '帮我查看港区3台设备的状态，把在线且电量超过50%的设备安排去巡检A区。'

/** Shown before the first message. The first one is recommended. */
export const PROMPTS = [SAMPLE_REQUEST, '3台设备现在是什么状态？', '用电量超过30%的设备，10分钟后沿边环绕巡检A区']
