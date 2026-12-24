# 界面版本留图

同一个脚本、同样的操作步骤，1440×900（2 倍清晰度）。文件夹名是“版本号-Git 提交号”。

- `v1-8dc45c6`：第一次验收前。验收后才补拍，方法是从 Git 取出该提交重新运行。
- `v2-88dd0e7`：按第一次验收的 4 条意见修改后。
- `v3-2234fa0`：完成执行、途中离线、说明抽屉，用于第二次验收。
- `v4-c515210`：按第二次验收的 4 条意见修改后。
- `v5-4ae291a`：顶部导航、状态颜色和预设提示修改后。
- `v6-8e964cc`：统一用色规则和对比度后。
- `v7-6ee4ed1`：离线后可以重新安排。
- `v8-neutral`：背景改为中性色，顶栏分组，巡检方式加图标。截图和代码在同一次提交里，所以没有提交号。
- `v9-input-topbar`：已选对象放进输入框，顶栏加设备圆圈，巡检方式图标重画。同样没有提交号。
- `v10-quiet-buttons`：次要按钮去掉亮边框，收起按钮换成侧栏图标，详情卡避开航线和 A区。同样没有提交号。
- `v11-logo`：只换了左上角 logo，所以只留[初始态势](v11-logo/01-initial.webp)一张。
- `v12-execution-record`：执行过程改成“执行记录”，飞过的航段不再显示箭头。只留确认之后的状态，并新增[正常完成](v12-execution-record/30-completed-normally.webp)。
- `v13-device-count`：标题下加了在线和离线台数，只留[初始态势](v13-device-count/01-initial.webp)和[途中离线](v13-device-count/12-link-lost.webp)两张。
- `v14-phone`：手机版，宽 390，有[初始态势](v14-phone/01-initial.webp)、[筛选完成](v14-phone/03-screened-waiting-for-time.webp)、[任务待确认](v14-phone/04-preview-zigzag.webp)、[巡检中](v14-phone/11-patrolling.webp)和[途中离线](v14-phone/12-link-lost.webp)。步骤条改为按飞行距离填充，电脑端也一样，见[途中离线（电脑端）](v14-phone/12-link-lost-desktop.webp)。
- `v15-map-colors`：顶栏改为一行，地图按材料上色，离线小圆点改为均匀的 6 段。只留[初始态势](v15-map-colors/01-initial.webp)、[筛选完成](v15-map-colors/03-screened-waiting-for-time.webp)、[巡检中](v15-map-colors/11-patrolling.webp)和[途中离线](v15-map-colors/12-link-lost.webp)四张。
- `readme-patrolling.webp`：README 开头用的正常巡检中，加了 AI 头像后的界面。

v1 和 v2 的标题还是旧名称，保留原样。

v1 到 v2 变化最大的是 03、06、07、08。每条修改的原因见 [迭代记录](../ITERATION_LOG.md)。

| 任务状态 | v1 | v2 | v3 | v4 | v5 | v6 | v7 | v8 | v9 | v10 |
|---|---|---|---|---|---|---|---|---|---|---|
| 01 初始态势 | ![v1 初始态势](v1-8dc45c6/01-initial.webp) | ![v2 初始态势](v2-88dd0e7/01-initial.webp) | ![v3](v3-2234fa0/01-initial.webp) | ![v4](v4-c515210/01-initial.webp) | ![v5](v5-4ae291a/01-initial.webp) | ![v6](v6-8e964cc/01-initial.webp) | ![v7](v7-6ee4ed1/01-initial.webp) | ![v8](v8-neutral/01-initial.webp) | ![v9](v9-input-topbar/01-initial.webp) | ![v10](v10-quiet-buttons/01-initial.webp) |
| 02 查看设备 B，并加入对话 | ![v1 查看设备 B，并加入对话](v1-8dc45c6/02-device-detail-and-context.webp) | ![v2 查看设备 B，并加入对话](v2-88dd0e7/02-device-detail-and-context.webp) | ![v3](v3-2234fa0/02-device-detail-and-context.webp) | ![v4](v4-c515210/02-device-detail-and-context.webp) | ![v5](v5-4ae291a/02-device-detail-and-context.webp) | ![v6](v6-8e964cc/02-device-detail-and-context.webp) | ![v7](v7-6ee4ed1/02-device-detail-and-context.webp) | ![v8](v8-neutral/02-device-detail-and-context.webp) | ![v9](v9-input-topbar/02-device-detail-and-context.webp) | ![v10](v10-quiet-buttons/02-device-detail-and-context.webp) |
| 03 筛选完成，等待开始时间 | ![v1 筛选完成，等待开始时间](v1-8dc45c6/03-screened-waiting-for-time.webp) | ![v2 筛选完成，等待开始时间](v2-88dd0e7/03-screened-waiting-for-time.webp) | ![v3](v3-2234fa0/03-screened-waiting-for-time.webp) | ![v4](v4-c515210/03-screened-waiting-for-time.webp) | ![v5](v5-4ae291a/03-screened-waiting-for-time.webp) | ![v6](v6-8e964cc/03-screened-waiting-for-time.webp) | ![v7](v7-6ee4ed1/03-screened-waiting-for-time.webp) | ![v8](v8-neutral/03-screened-waiting-for-time.webp) | ![v9](v9-input-topbar/03-screened-waiting-for-time.webp) | ![v10](v10-quiet-buttons/03-screened-waiting-for-time.webp) |
| 04 任务待确认：弓字形 | ![v1 任务待确认：弓字形](v1-8dc45c6/04-preview-zigzag.webp) | ![v2 任务待确认：弓字形](v2-88dd0e7/04-preview-zigzag.webp) | ![v3](v3-2234fa0/04-preview-zigzag.webp) | ![v4](v4-c515210/04-preview-zigzag.webp) | ![v5](v5-4ae291a/04-preview-zigzag.webp) | ![v6](v6-8e964cc/04-preview-zigzag.webp) | ![v7](v7-6ee4ed1/04-preview-zigzag.webp) | ![v8](v8-neutral/04-preview-zigzag.webp) | ![v9](v9-input-topbar/04-preview-zigzag.webp) | ![v10](v10-quiet-buttons/04-preview-zigzag.webp) |
| 05 任务待确认：沿边环绕 | ![v1 任务待确认：沿边环绕](v1-8dc45c6/05-preview-perimeter.webp) | ![v2 任务待确认：沿边环绕](v2-88dd0e7/05-preview-perimeter.webp) | ![v3](v3-2234fa0/05-preview-perimeter.webp) | ![v4](v4-c515210/05-preview-perimeter.webp) | ![v5](v5-4ae291a/05-preview-perimeter.webp) | ![v6](v6-8e964cc/05-preview-perimeter.webp) | ![v7](v7-6ee4ed1/05-preview-perimeter.webp) | ![v8](v8-neutral/05-preview-perimeter.webp) | ![v9](v9-input-topbar/05-preview-perimeter.webp) | ![v10](v10-quiet-buttons/05-preview-perimeter.webp) |
| 06 任务用 A，从旧卡片查看 B | ![v1 任务用 A，从旧卡片查看 B](v1-8dc45c6/06-viewing-B-while-task-uses-A.webp) | ![v2 任务用 A，从旧卡片查看 B](v2-88dd0e7/06-viewing-B-while-task-uses-A.webp) | ![v3](v3-2234fa0/06-viewing-B-while-task-uses-A.webp) | ![v4](v4-c515210/06-viewing-B-while-task-uses-A.webp) | ![v5](v5-4ae291a/06-viewing-B-while-task-uses-A.webp) | ![v6](v6-8e964cc/06-viewing-B-while-task-uses-A.webp) | ![v7](v7-6ee4ed1/06-viewing-B-while-task-uses-A.webp) | ![v8](v8-neutral/06-viewing-B-while-task-uses-A.webp) | ![v9](v9-input-topbar/06-viewing-B-while-task-uses-A.webp) | ![v10](v10-quiet-buttons/06-viewing-B-while-task-uses-A.webp) |
| 07 改选 B：电量不符合，被拦截 | ![v1 改选 B：电量不符合，被拦截](v1-8dc45c6/07-blocked-battery.webp) | ![v2 改选 B：电量不符合，被拦截](v2-88dd0e7/07-blocked-battery.webp) | ![v3](v3-2234fa0/07-blocked-battery.webp) | ![v4](v4-c515210/07-blocked-battery.webp) | ![v5](v5-4ae291a/07-blocked-battery.webp) | ![v6](v6-8e964cc/07-blocked-battery.webp) | ![v7](v7-6ee4ed1/07-blocked-battery.webp) | ![v8](v8-neutral/07-blocked-battery.webp) | ![v9](v9-input-topbar/07-blocked-battery.webp) | ![v10](v10-quiet-buttons/07-blocked-battery.webp) |
| 08 改选 C：离线，被拦截 | ![v1 改选 C：离线，被拦截](v1-8dc45c6/08-blocked-offline.webp) | ![v2 改选 C：离线，被拦截](v2-88dd0e7/08-blocked-offline.webp) | ![v3](v3-2234fa0/08-blocked-offline.webp) | ![v4](v4-c515210/08-blocked-offline.webp) | ![v5](v5-4ae291a/08-blocked-offline.webp) | ![v6](v6-8e964cc/08-blocked-offline.webp) | ![v7](v7-6ee4ed1/08-blocked-offline.webp) | ![v8](v8-neutral/08-blocked-offline.webp) | ![v9](v9-input-topbar/08-blocked-offline.webp) | ![v10](v10-quiet-buttons/08-blocked-offline.webp) |
| 09 任务已确认 | ![v1 任务已确认](v1-8dc45c6/09-confirmed.webp) | ![v2 任务已确认](v2-88dd0e7/09-confirmed.webp) | ![v3](v3-2234fa0/09-confirmed.webp) | ![v4](v4-c515210/09-confirmed.webp) | ![v5](v5-4ae291a/09-confirmed.webp) | ![v6](v6-8e964cc/09-confirmed.webp) | ![v7](v7-6ee4ed1/09-confirmed.webp) | ![v8](v8-neutral/09-confirmed.webp) | ![v9](v9-input-topbar/09-confirmed.webp) | ![v10](v10-quiet-buttons/09-confirmed.webp) |

## v3 新增状态

| 任务状态 | v3 | v4 | v5 | v6 | v7 | v8 | v9 | v10 |
|---|---|---|---|---|---|---|---|---|
| 10 飞往 A区 | ![飞往 A区](v3-2234fa0/10-flying-to-zone.webp) | ![v4](v4-c515210/10-flying-to-zone.webp) | ![v5](v5-4ae291a/10-flying-to-zone.webp) | ![v6](v6-8e964cc/10-flying-to-zone.webp) | ![v7](v7-6ee4ed1/10-flying-to-zone.webp) | ![v8](v8-neutral/10-flying-to-zone.webp) | ![v9](v9-input-topbar/10-flying-to-zone.webp) | ![v10](v10-quiet-buttons/10-flying-to-zone.webp) |
| 11 巡检中 | ![巡检中](v3-2234fa0/11-patrolling.webp) | ![v4](v4-c515210/11-patrolling.webp) | ![v5](v5-4ae291a/11-patrolling.webp) | ![v6](v6-8e964cc/11-patrolling.webp) | ![v7](v7-6ee4ed1/11-patrolling.webp) | ![v8](v8-neutral/11-patrolling.webp) | ![v9](v9-input-topbar/11-patrolling.webp) | ![v10](v10-quiet-buttons/11-patrolling.webp) |
| 12 途中离线 | ![途中离线](v3-2234fa0/12-link-lost.webp) | ![v4](v4-c515210/12-link-lost.webp) | ![v5](v5-4ae291a/12-link-lost.webp) | ![v6](v6-8e964cc/12-link-lost.webp) | ![v7](v7-6ee4ed1/12-link-lost.webp) | ![v8](v8-neutral/12-link-lost.webp) | ![v9](v9-input-topbar/12-link-lost.webp) | ![v10](v10-quiet-buttons/12-link-lost.webp) |
| 13 正在重连 | ![正在重连](v3-2234fa0/13-reconnecting.webp) | ![v4](v4-c515210/13-reconnecting.webp) | ![v5](v5-4ae291a/13-reconnecting.webp) | ![v6](v6-8e964cc/13-reconnecting.webp) | ![v7](v7-6ee4ed1/13-reconnecting.webp) | ![v8](v8-neutral/13-reconnecting.webp) | ![v9](v9-input-topbar/13-reconnecting.webp) | ![v10](v10-quiet-buttons/13-reconnecting.webp) |
| 14 从断点继续 | ![从断点继续](v3-2234fa0/14-resumed-from-breakpoint.webp) | ![v4](v4-c515210/14-resumed-from-breakpoint.webp) | ![v5](v5-4ae291a/14-resumed-from-breakpoint.webp) | ![v6](v6-8e964cc/14-resumed-from-breakpoint.webp) | ![v7](v7-6ee4ed1/14-resumed-from-breakpoint.webp) | ![v8](v8-neutral/14-resumed-from-breakpoint.webp) | ![v9](v9-input-topbar/14-resumed-from-breakpoint.webp) | ![v10](v10-quiet-buttons/14-resumed-from-breakpoint.webp) |
| 15 巡检完成 | ![巡检完成](v3-2234fa0/15-completed.webp) | ![v4](v4-c515210/15-completed.webp) | ![v5](v5-4ae291a/15-completed.webp) | ![v6](v6-8e964cc/15-completed.webp) | ![v7](v7-6ee4ed1/15-completed.webp) | ![v8](v8-neutral/15-completed.webp) | ![v9](v9-input-topbar/15-completed.webp) | ![v10](v10-quiet-buttons/15-completed.webp) |
| 16 等待开始时间 | ![等待开始时间](v3-2234fa0/16-scheduled.webp) | ![v4](v4-c515210/16-scheduled.webp) | ![v5](v5-4ae291a/16-scheduled.webp) | ![v6](v6-8e964cc/16-scheduled.webp) | ![v7](v7-6ee4ed1/16-scheduled.webp) | ![v8](v8-neutral/16-scheduled.webp) | ![v9](v9-input-topbar/16-scheduled.webp) | ![v10](v10-quiet-buttons/16-scheduled.webp) |
| 17 结束任务并记录断点 | ![结束任务并记录断点](v3-2234fa0/17-ended-with-breakpoint.webp) | ![v4](v4-c515210/17-ended-with-breakpoint.webp) | ![v5](v5-4ae291a/17-ended-with-breakpoint.webp) | ![v6](v6-8e964cc/17-ended-with-breakpoint.webp) | ![v7](v7-6ee4ed1/17-ended-with-breakpoint.webp) | ![v8](v8-neutral/17-ended-with-breakpoint.webp) | ![v9](v9-input-topbar/17-ended-with-breakpoint.webp) | ![v10](v10-quiet-buttons/17-ended-with-breakpoint.webp) |
| 18 设计与迭代说明 | ![设计与迭代说明](v3-2234fa0/18-notes.webp) | ![v4](v4-c515210/18-notes.webp) | ![v5](v5-4ae291a/18-notes.webp) | ![v6](v6-8e964cc/18-notes.webp) | ![v7](v7-6ee4ed1/18-notes.webp) | ![v8](v8-neutral/18-notes.webp) | ![v9](v9-input-topbar/18-notes.webp) | ![v10](v10-quiet-buttons/18-notes.webp) |

## v5 新增状态

| 状态 | v5 | v6 | v7 | v8 | v9 | v10 |
|---|---|---|---|---|---|---|
| 19 预设提示：聚焦和悬停 | ![预设提示：聚焦和悬停](v5-4ae291a/19-prompts-focus-and-hover.webp) | ![v6](v6-8e964cc/19-prompts-focus-and-hover.webp) | ![v7](v7-6ee4ed1/19-prompts-focus-and-hover.webp) | ![v8](v8-neutral/19-prompts-focus-and-hover.webp) | ![v9](v9-input-topbar/19-prompts-focus-and-hover.webp) | ![v10](v10-quiet-buttons/19-prompts-focus-and-hover.webp) |
| 20 点第 2 条提示 | ![点第 2 条提示](v5-4ae291a/20-prompt-device-status.webp) | ![v6](v6-8e964cc/20-prompt-device-status.webp) | ![v7](v7-6ee4ed1/20-prompt-device-status.webp) | ![v8](v8-neutral/20-prompt-device-status.webp) | ![v9](v9-input-topbar/20-prompt-device-status.webp) | ![v10](v10-quiet-buttons/20-prompt-device-status.webp) |
| 21 点第 3 条提示 | ![点第 3 条提示](v5-4ae291a/21-prompt-30-percent-perimeter.webp) | ![v6](v6-8e964cc/21-prompt-30-percent-perimeter.webp) | ![v7](v7-6ee4ed1/21-prompt-30-percent-perimeter.webp) | ![v8](v8-neutral/21-prompt-30-percent-perimeter.webp) | ![v9](v9-input-topbar/21-prompt-30-percent-perimeter.webp) | ![v10](v10-quiet-buttons/21-prompt-30-percent-perimeter.webp) |
| 22 回复里的示例请求 | ![回复里的示例请求](v5-4ae291a/22-suggestion-in-reply.webp) | ![v6](v6-8e964cc/22-suggestion-in-reply.webp) | ![v7](v7-6ee4ed1/22-suggestion-in-reply.webp) | ![v8](v8-neutral/22-suggestion-in-reply.webp) | ![v9](v9-input-topbar/22-suggestion-in-reply.webp) | ![v10](v10-quiet-buttons/22-suggestion-in-reply.webp) |

## v7 新增状态

| 状态 | v7 | v8 | v9 | v10 |
|---|---|---|---|---|
| 23 离线，设备 B 符合条件 | ![离线，设备 B 符合条件](v7-6ee4ed1/23-lost-with-replacement.webp) | ![v8](v8-neutral/23-lost-with-replacement.webp) | ![v9](v9-input-topbar/23-lost-with-replacement.webp) | ![v10](v10-quiet-buttons/23-lost-with-replacement.webp) |
| 24 结束后可重新安排 | ![结束后可重新安排](v7-6ee4ed1/24-ended-with-reassign-option.webp) | ![v8](v8-neutral/24-ended-with-reassign-option.webp) | ![v9](v9-input-topbar/24-ended-with-reassign-option.webp) | ![v10](v10-quiet-buttons/24-ended-with-reassign-option.webp) |
| 25 重新安排给设备 B | ![重新安排给设备 B](v7-6ee4ed1/25-reassigned-to-B.webp) | ![v8](v8-neutral/25-reassigned-to-B.webp) | ![v9](v9-input-topbar/25-reassigned-to-B.webp) | ![v10](v10-quiet-buttons/25-reassigned-to-B.webp) |
| 26 设备 B 完成巡检 | ![设备 B 完成巡检](v7-6ee4ed1/26-completed-by-B.webp) | ![v8](v8-neutral/26-completed-by-B.webp) | ![v9](v9-input-topbar/26-completed-by-B.webp) | ![v10](v10-quiet-buttons/26-completed-by-B.webp) |

## v9 新增状态

| 状态 | v9 | v10 |
|---|---|---|
| 27 同时选三台设备和 A区 | ![同时选三台设备和 A区](v9-input-topbar/27-several-objects.webp) | ![v10](v10-quiet-buttons/27-several-objects.webp) |
| 28 逐个回答 | ![逐个回答](v9-input-topbar/28-several-objects-answered.webp) | ![v10](v10-quiet-buttons/28-several-objects-answered.webp) |

## v10 新增状态

| 状态 | v10 |
|---|---|
| 29 收起对话 | ![收起对话](v10-quiet-buttons/29-chat-collapsed.webp) |

## 拍新版本

先运行 `npm run dev`，再执行（需要 Node 22 和本机 Chrome）：

```bash
D=docs/screenshots/v9-提交号
for p in plan recover end notes prompts reassign normal; do PART=$p node scripts/capture.mjs $D & done; wait
```
