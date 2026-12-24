# 界面版本留图

同一个脚本、同样的操作步骤，1440×900（2 倍清晰度）。文件夹名是“版本号-Git 提交号”。

- `v1-8dc45c6`：第一次验收前。验收后才补拍，方法是从 Git 取出该提交重新运行。
- `v2-88dd0e7`：按第一次验收的 4 条意见修改后。

变化最大的是 03、06、07、08。每条修改的原因见 [迭代记录](../ITERATION_LOG.md)。

| 任务状态 | v1 | v2 |
|---|---|---|
| 01 初始态势 | ![v1 初始态势](v1-8dc45c6/01-initial.webp) | ![v2 初始态势](v2-88dd0e7/01-initial.webp) |
| 02 查看设备 B，并加入对话 | ![v1 查看设备 B，并加入对话](v1-8dc45c6/02-device-detail-and-context.webp) | ![v2 查看设备 B，并加入对话](v2-88dd0e7/02-device-detail-and-context.webp) |
| 03 筛选完成，等待开始时间 | ![v1 筛选完成，等待开始时间](v1-8dc45c6/03-screened-waiting-for-time.webp) | ![v2 筛选完成，等待开始时间](v2-88dd0e7/03-screened-waiting-for-time.webp) |
| 04 任务待确认：弓字形 | ![v1 任务待确认：弓字形](v1-8dc45c6/04-preview-zigzag.webp) | ![v2 任务待确认：弓字形](v2-88dd0e7/04-preview-zigzag.webp) |
| 05 任务待确认：沿边环绕 | ![v1 任务待确认：沿边环绕](v1-8dc45c6/05-preview-perimeter.webp) | ![v2 任务待确认：沿边环绕](v2-88dd0e7/05-preview-perimeter.webp) |
| 06 任务用 A，从旧卡片查看 B | ![v1 任务用 A，从旧卡片查看 B](v1-8dc45c6/06-viewing-B-while-task-uses-A.webp) | ![v2 任务用 A，从旧卡片查看 B](v2-88dd0e7/06-viewing-B-while-task-uses-A.webp) |
| 07 改选 B：电量不符合，被拦截 | ![v1 改选 B：电量不符合，被拦截](v1-8dc45c6/07-blocked-battery.webp) | ![v2 改选 B：电量不符合，被拦截](v2-88dd0e7/07-blocked-battery.webp) |
| 08 改选 C：离线，被拦截 | ![v1 改选 C：离线，被拦截](v1-8dc45c6/08-blocked-offline.webp) | ![v2 改选 C：离线，被拦截](v2-88dd0e7/08-blocked-offline.webp) |
| 09 任务已确认 | ![v1 任务已确认](v1-8dc45c6/09-confirmed.webp) | ![v2 任务已确认](v2-88dd0e7/09-confirmed.webp) |

## 拍新版本

先运行 `npm run dev`，再执行（需要 Node 22 和本机 Chrome）：

```bash
node scripts/capture.mjs docs/screenshots/v3-提交号
```
