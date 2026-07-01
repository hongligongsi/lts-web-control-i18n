# LTS Respooler — 调研笔记

> 起点:用户发了一个 LTS Web Control 的 `index.html`,我顺着挖出了 LTS Design 整套开源生态(固件 + 3 个客户端 + Web flasher + legacy downloads),然后发现:
> - LTS 自己就有官方 Android 客户端(我之前不知道)
> - LTS BLE 协议完全公开(单 service + 单 characteristic + JSON over BLE)
> - LTS 客户端名叫 "LTS Control for Android" —— 跟官方撞名(我也叫这个,巧合)
> - LTS 固件**只发 .bin,不发 .ino 源码**(README 承诺有 raw code,实际仓库里没有)

本目录是"如果以后还要做 LTS-Respooler 相关 Android 客户端 / 自己造协议 / 写 ESP32 固件 / 复刻硬件"的完整参考。

## 文件清单

| 文件 / 目录 | 内容 | 大小 |
|---|---|---|
| `00-SUMMARY.md` | 学习笔记主文件(协议、架构、UI 字段对比、法律声明) | 约 9KB |
| `BLE-PROTOCOL-REFERENCE.md` | 完整 BLE 协议 reference(12 章节 + 5 附录,含 OTA 拓扑和 changelog) | 约 21KB |
| `web-index.html` | LTS Web Control 主页 HTML 完整原文 | 约 26KB |
| `i18n.js` | 中英文翻译字典(94 个键 × 2 语言,无外部依赖) | 约 13KB |
| `lts-official-android/` | LTS 官方 Android 仓库镜像(MPL-2.0) | 约 152KB |
| `lts-web-flasher/` | LTS Web Flasher 源码(`flashing-manager.js` 含 OTA URL) | 约 56KB |
| `lts-firmware/` | LTS-Respooler 仓库文档(README + 完整 changelog) | 约 28KB |
| `lts-firmware/LTS-Downloads/` | LTS-Downloads 仓库文档(legacy mirror) | 约 3KB |

## LTS 官方仓库 / 站点(全部摸清)

### 官方仓库

| 仓库 | 用途 | 协议 | 链接 |
|---|---|---|---|
| LTS-Control-Android | Kotlin Compose Android 客户端 | MPL-2.0 | [github](https://github.com/LukasT03/LTS-Control-Android) |
| LTS-Control-iOS | iOS Swift 客户端(App Store id 6742149969) | 待定 | [github](https://github.com/LukasT03/LTS-Control-iOS) |
| LTS-Control-Web | WebBluetooth 客户端 | 待定 | [github](https://github.com/LukasT03/LTS-Control-Web) |
| LTS-Respooler | ESP32 固件 + 3D 模型 + Gerber | MIT | [github](https://github.com/LukasT03/LTS-Respooler) |
| LTS-Downloads | legacy 固件下载镜像 | MPL-2.0 | 阿里云盘 mirror |
| lts-design.com | 官网 + Web flasher | / | [网站](https://lts-design.com) |

### LTS Respooler 家族

| 型号 | 关系 |
|---|---|
| LTS-Respooler V4 | 老版本,无舵机 |
| LTS-Respooler Pro | 在售型号,固件 1.2.1+,带舵机自动剪线 |

## 本目录做什么

把 LTS 整套生态摸透后,做这几件事:

### 1. 中英文翻译

- i18n.js:94 个英文键 × 2 = 188 翻译
- 头部加 EN / 中 切换按钮
- localStorage 持久化,跟随浏览器语言
- 完整 source 在 [00-SUMMARY.md](00-SUMMARY.md) 与 [BLE-PROTOCOL-REFERENCE.md](BLE-PROTOCOL-REFERENCE.md)

### 2. BLE 协议参考

完整 BLE 通信 reference(12 章节 + 5 附录),可以从这个文件:

- 写出 nRF Connect / PacketLogger 抓包脚本
- 写自己 ESP32 固件 stub
- 写非官方的命令行客户端(比如用 `gatttool` 或 `bleak`)

### 3. Web Flasher 镜像

`lts-web-flasher/` 已抓源码,包含:
- `flashing-manager.js`(ESP Web Tools 封装 + OTA URL)
- `index.html`(整页 UI)
- `styles.css`

如果以后想**离线刷固件**(比如 LTS 服务器挂了),这里就是 baseline。

### 4. 上游固件镜像

`lts-firmware/`:
- `Firmware/latest_board_firmware.txt` — 当前最新版 .bin 下载地址
- LTS-Downloads 是阿里云盘镜像,作者迁过来过

## 怎么读

### 我完全不懂 BLE,从哪里开始?

读 [00-SUMMARY.md](00-SUMMARY.md) 第 1-3 节:背景、协议总体、字段约定。
然后跳到 [BLE-PROTOCOL-REFERENCE.md](BLE-PROTOCOL-REFERENCE.md) 第 1 章节"总体框架"。

### 我已经会用 nRF Connect 抓包,只看协议怎么对应?

直接 [BLE-PROTOCOL-REFERENCE.md](BLE-PROTOCOL-REFERENCE.md) — 全文当 reference 用。

### 我想自己写 ESP32 固件?

[BLE-PROTOCOL-REFERENCE.md](BLE-PROTOCOL-REFERENCE.md) 末尾的"附录 D:OTA 拓扑" + `lts-firmware/README.md` 里 关于 Motor / Fan / LED / Servo 控制细节。

## 法律声明

所有 LTS 官方仓库遵循其原作者协议:
- Android 客户端:MPL-2.0
- 固件 + 3D 模型:MIT
- 其他仓库:待标注的按原 LICENSE 走

`web-index.html` 是 LTS 官方 Web Bluetooth 客户端 HTML 镜像,版权 LTS Design。
我们的 `i18n.js` 与翻译是新增贡献,与 LTS HTML 是文件级独立 deliverable(翻译节点用 `data-i18n` 标注)。

如有任何协议疑问,请联系 LTS Design 官方。

## 贡献

- 翻译错误:**不要直接提 PR 改 LTS 官方 HTML**
  - 改 LTS HTML 会污染 MPL-2.0 标识;我们保持 verbatim 不动官方 HTML
  - 翻译错误改 `i18n.js` 就行,这是我们自己的文件
- 字段缺失:确认 LTS Web Bluetooth 客户端 / iOS / Android 三端一致后再加

## 元信息

- 抓取时间:2026-06-30
- 抓取者:openclaw agent(用户 `用户632588` 委托)
- 翻译版本号:i18n / zh-CN (2026-06-30)
- 总大小:约 312 KB(不含 git)
