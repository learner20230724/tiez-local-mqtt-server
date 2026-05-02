# TieZ Local MQTT Server

为 [TieZ Clipboard](https://github.com/jimuzhe/tiez-clipboard) 和 [TieZ Mobile](https://github.com/jimuzhe/tiez-mobile) 提供的**局域网自托管 MQTT 服务器**，在手机与电脑之间实现剪贴板实时同步。

> **背景**：TieZ 官方云端 MQTT 服务已停止，本项目作为原项目的延伸方案，帮助用户在局域网内零成本自建 MQTT 服务器，恢复手机 → 电脑的剪贴板实时推送功能。

---

## 📌 与原项目的关系

本项目**不是** TieZ 的官方组件，而是基于以下开源项目的独立延伸：

| 原项目 | 地址 | 协议 |
|--------|------|------|
| TieZ Clipboard (电脑端) | [jimuzhe/tiez-clipboard](https://github.com/jimuzhe/tiez-clipboard) | GPL-3.0 |
| TieZ Mobile (手机端) | [jimuzhe/tiez-mobile](https://github.com/jimuzhe/tiez-mobile) | GPL-3.0 |

**TieZ 本身已经支持自定义 MQTT 服务器地址**，本项目只是帮你把服务器跑起来。所有剪贴板管理功能、UI 界面、同步逻辑均属于原开发者，请尊重原项目的 GPL-3.0 协议。

---

## ✨ 特性

- 🔌 **零配置启动**：双击脚本即可运行，无需安装 Mosquitto 等额外软件
- 🖥️ **后台静默运行**：提供 VBS 脚本，无窗口、无打扰
- 🔪 **自动端口清理**：检测并结束残留的 node 进程，避免端口冲突
- 📡 **双协议支持**：同时提供原生 MQTT (1883) 和 WebSocket (8083)，电脑端和手机端各取所需
- 🔥 **防火墙诊断**：启动时自动提示常见连接问题的排查方法
- 🏠 **纯局域网**：数据不走公网，隐私安全，无需公网 IP 和域名

---

## 📁 文件说明

| 文件 | 说明 |
|------|------|
| `start.bat` | 首次运行 / 调试用。显示命令行窗口，可看到完整日志 |
| `start-background.vbs` | **日常使用推荐**。完全隐藏窗口，后台运行；首次使用会自动提示安装依赖 |
| `stop.bat` | 一键结束后台所有 node.exe 进程 |
| `index.js` | MQTT 服务器核心（Node.js + Aedes） |
| `package.json` | Node.js 依赖配置 |
| `README.md` | 本文档 |

---

## 🚀 快速开始

### 环境要求

- Windows 10/11
- 已安装 [Node.js](https://nodejs.org/)（≥ 14，安装时勾选 Add to PATH）
- 手机与电脑连接**同一个 WiFi / 路由器**

### 启动服务器

**方式 A：隐藏窗口（推荐日常使用）**

双击 `start-background.vbs`。

- 无任何弹窗打扰
- 如果首次使用缺少依赖，会弹窗询问是否自动安装
- 启动后可在任务管理器看到 `node.exe` 进程

**方式 B：显示窗口（首次安装 / 排查问题）**

双击 `start.bat`。

- 首次运行会自动 `npm install` 下载依赖（约 1~2 分钟）
- 窗口中会显示服务器日志、客户端连接记录
- 按 `Ctrl + C` 停止

**停止服务**

双击 `stop.bat`，或打开任务管理器结束 `node.exe` 进程。

---

## ⚙️ 完整配置项对照表

### 电脑端 TieZ 配置

打开 TieZ → **设置 → MQTT 同步**：

| 配置项 | 存储键名 | 推荐值 | 说明 |
|--------|---------|--------|------|
| 启用 MQTT | `mqtt_enabled` | ✅ 开启 | 必须打开 |
| 协议 | `mqtt_protocol` | `mqtt://` | 电脑端使用原生 TCP 协议 |
| 服务器地址 | `mqtt_server` | `192.168.x.x` | 填服务器窗口中**排名第一的 IP** |
| 端口 | `mqtt_port` | `1883` | 默认 MQTT TCP 端口 |
| 用户名 | `mqtt_username` | 留空 | 本服务器无需认证 |
| 密码 | `mqtt_password` | 留空 | 本服务器无需认证 |
| 主题 (Topic) | `mqtt_topic` | `tiez/sync` | 任意自定义，需与手机端一致 |
| 客户端 ID | `mqtt_client_id` | `pc_tiez` | 任意唯一标识 |
| TLS 不安全模式 | `mqtt_tls_insecure` | 不勾选 | 局域网内无 TLS |
| 推送通知 | `mqtt_notification_enabled` | 按需 | 收到 MQTT 消息时是否弹系统通知 |

连接成功后，`start.bat` 窗口会显示：
```
[CLIENT] 已连接: tiez_pc_xxxxxx
[SUBSCRIBE] tiez_pc_xxxxxx -> tiez/sync/#
```

### 手机端 TieZ Mobile 配置

打开 App → **设置 → MQTT 推送配置**：

| 配置项 | 存储键名 | 推荐值 | 说明 |
|--------|---------|--------|------|
| 服务器地址 (Host) | `mqttServer` | `192.168.x.x` | 与电脑端同一个 IP |
| 端口 | `mqttPort` | `8083` | **WebSocket 端口**（不是 1883） |
| 协议 | `mqttProtocol` | `ws://` | ⚠️ 手机端只支持 ws:// / wss:// |
| WebSocket 路径 | `mqttWsPath` | `/` | ⚠️ **必须改为 `/`**，默认 `/mqtt` 不适用 |
| 用户名 | `mqttUsername` | 留空 | 无需认证 |
| 密码 | `mqttPassword` | 留空 | 无需认证 |
| 主题 (Topic) | `mqttTopic` | `tiez/sync` | 必须与电脑端完全一致 |
| 客户端 ID | `mqttClientId` | `mobile_tiez` | 任意唯一标识 |
| TLS 不安全模式 | `mqttTlsInsecure` | 不勾选 | |
| **推送策略** | `pushStrategy` | **MQTT** | ⚠️ 关键！必须选 MQTT |

> 修改完成后，点击页面底部的 **【保存 MQTT 配置】** 按钮。

---

## ✅ 使用方式

### 手机 → 电脑（自动粘贴）

1. 手机上复制任意文字
2. 打开 TieZ Mobile → 首页（同步页）→ 点击 **「推送剪贴板」**
3. 电脑端自动收到并写入系统剪贴板，直接 `Ctrl + V` 粘贴

**快捷方式（Android）**：
- 下拉通知栏 → 点击 **TieZ 磁贴** → 一键推送，无需打开 App
- 长按应用图标 → 选择 **"同步到 PC"**
- 开启 **「打开应用后自动推送」**，每次打开 App 自动推一次

> ⚠️ **无法实现"复制即自动同步"**：iOS / Android 系统限制，后台 App 无法持续监听剪贴板变化，所有第三方工具（包括官方云）都必须手动触发推送。

### 电脑 → 手机

当前 TieZ 电脑端 MQTT 只有**接收**功能，电脑复制后**不会自动**发到手机。

如需传文字到手机，请使用 TieZ 自带的**局域网文件传输**：电脑端开启「文件传输」→ 手机扫码连接 → 在聊天窗口互发文字/文件。

---

## ⚠️ 常见问题

### 手机提示 "MQTT 连接超时"

1. **确认同个 WiFi**：手机不能连 5G/4G，必须和电脑同一路由器；某些路由器的"访客网络"会隔离设备
2. **检查防火墙**：临时关闭测试 → `Windows 安全中心 → 防火墙和网络保护 → 专用网络防火墙 → 关闭`
3. **确认 IP 正确**：使用服务器窗口中**排名第一的推荐 IP**
4. **确认手机端配置**：
   - 协议必须是 `ws://`
   - 端口必须是 `8083`
   - **WebSocket 路径必须是 `/`**（默认是 `/mqtt`，一定要改）
   - 主题必须和电脑端**完全一致**
5. **网络验证**：在手机浏览器访问 `http://192.168.x.x:8083`，如果显示 `TieZ Local MQTT Server is running.`，说明网络通；如果连不上，就是防火墙或网络隔离问题

### 提示 "端口已被占用"

之前启动的进程还在后台。解决方法：
- 双击 `stop.bat`
- 或打开任务管理器结束所有 `node.exe`

### 双击 `start-background.vbs` 没反应

1. 确认已安装 Node.js
2. 首次使用必须先运行一次 `start.bat` 完成依赖安装
3. 被杀毒软件拦截时，将文件夹添加到白名单

---

## 🛠️ 自定义端口

编辑 `index.js`：
```js
tcpServer.listen(1883, ...);   // 电脑端 MQTT 端口
httpServer.listen(8083, ...);  // 手机端 WebSocket 端口
```
修改后同步修改 TieZ 和手机端的端口配置。

---

## 📜 开源协议

本项目（启动脚本和 MQTT Broker 封装）采用 **MIT 协议**。

TieZ Clipboard 与 TieZ Mobile 的版权归原开发者 [jimuzhe](https://github.com/jimuzhe) 所有，遵循 **GPL-3.0** 协议。本项目仅为上述软件的配套辅助工具，不改变、不替换原软件的任何功能与代码。
