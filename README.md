# 打卡器 (Clocker)

一款 Android 运动打卡应用，基于 [Tauri](https://tauri.app) v2 + React + Rust 构建。

记录你的训练、创建运动队列、追踪运动数据。

## 功能

- **运动库** — 创建运动项目，设置每组个数、组数、休息时间，可选重量和备注
- **单项训练** — 选择一个运动，按顺序完成所有组
- **队列训练** — 将多个运动串联成训练序列，自动切换
- **组间休息** — 自动倒计时，支持跳过
- **训练记录** — 查看历史训练，查看每组详情，支持筛选删除
- **数据导出** — 导出 JSON 格式的训练数据，支持按日期范围筛选
- **统计图表** — 运动时长 / 完成组数柱状图，各项目详情含均组时间
- **儿童锁** — 长按解锁退出训练，防止误触

## 技术栈

| 层 | 技术 |
|-------|-----------|
| 移动端壳 | [Tauri v2](https://v2.tauri.app) (Android) |
| 前端 | React 19, TypeScript, Vite |
| 后端 | Rust (Tauri commands) |
| 数据库 | SQLite via `rusqlite` |
| 图表 | Recharts |
| UI | Material Web Components (`md-*`) |

## 项目结构

```
clocker/
├── src/                    # React 前端
│   ├── components/         # 共享组件 (EmptyState 等)
│   ├── hooks/              # 自定义 Hooks (useTimer, useWakeLock)
│   ├── lib/                # API 命令、工具函数、状态管理
│   └── pages/              # 页面组件 (Dashboard, Exercises, History, Stats...)
├── src-tauri/              # Rust 后端
│   └── src/
│       ├── commands/       # Tauri 命令 (exercises, workouts, queues, export)
│       └── db/             # 数据库模型与迁移
└── README.md
```

## 自行构建

前置条件：[Tauri v2 Android 环境配置](https://v2.tauri.app/start/prerequisites/)

```bash
cd clocker

# 安装 JS 依赖
npm install

# 构建 Android APK
npx tauri android build --target aarch64

# 安装到连接的设备
adb install -r src-tauri/gen/android/app/build/outputs/apk/universal/release/app-universal-release-unsigned.apk
```

## 许可证

MIT
