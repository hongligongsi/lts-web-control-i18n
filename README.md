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
| `00-SUMMARY.md` | 学习笔记主文件(协议、架构、UI 字段对比、法律声明) | ~9KB |
| `BLE-PROTOCOL-REFERENCE.md` | 完整 BLE 协议 reference(12 章节 + 5 附录,含 OTA 拓扑和 changelog) | ~21KB |
| `web-index.html` | LTS Web Control 主页 HTML 完整原文 | ~26KB |
| `lts-official-android/` | LTS 官方 Android 仓库镜像(MPL-2.0) | ~152KB |
| `lts-web-flasher/` | LTS Web Flasher 源码(`flashing-manager.js` 含 OTA URL) | ~56KB |
| `lts-firmware/` | LTS-Respooler 仓库文档(README + 完整 changelog) | ~28KB |
| `lts-firmware/LTS-Downloads/` | LTS-Downloads 仓库文档(legacy mirror) | ~3KB |

## LTS 官方 6 个仓库 / 6 个站点(全部摸清)

| 仓库 / 站点 | 用途 | License | URL |
|---|---|---|---|
| `LukasT03/LTS-Control-Android` | Kotlin Compose Android 客户端 | MPL-2.0 | https://github.com/LukasT03/LTS-Control-Android |
| `LukasT03/LTS-Control-iOS` | iOS Swift 客户端(App Store id 6742149969) | TBD | https://github.com/LukasT03/LTS-Control-iOS |
| `LukasT03/LTS-Control-Web` | WebBluetooth 客户端 | TBD | https://github.com/LukasT03/LTS-Control-Web |
| `LukasT03/LTS-Respooler` | ESP32 固件 + 3D 模型 + Gerber | MIT | https://github.com/LukasT03/LTS-Respooler |
| `LukasT03/LTS-Web-Flasher` | WebSerial 烧录工具 | (未声明) | https://github.com/LukasT03/LTS-Web-Flasher |
| `LukasT03/LTS-Downloads` | Legacy 下载 mirror | MIT | https://github.com/LukasT03/LTS-Downloads |

| 站点 | 用途 |
|---|---|
| `lukast03.github.io/lts-web-control/` | WebBluetooth 控制主页 |
| `flash.lts-design.com` | Web 烧录界面 |
| `respooler.lts-design.com` | OTA firmware 托管 |
| `download.lts-design.com` | Legacy downloads(CNAME → LTS-Downloads) |
| `lts-design.com` | 设计公司主页 |

## 核心结论

1. **LTS Respooler 走 JSON over BLE**(单 service + 单 characteristic,MTU 512)
2. **GATT UUID 已公开**:`9E05D06D-68A7-4E1F-A503-AE26713AC101`(service),`7CB2F1B4-7E3F-43D2-8C92-DF58C9A7B1A8`(characteristic)
3. **设备广播名**:"esp32 PCB"
4. **设备状态**:7 状态 IDLE/RUNNING/PAUSED/AUTO_STOP/UPDATING/DONE/ERROR
5. **命令**:14 个 SET 字段 + 5 个 CMD 命令(START/STOP/PAUSE/OTA/WIFI_SCAN/WIFI_CONNECT)
6. **状态字段**:20+ 个(TEMP/PROG/REM/HAS_FIL/WIFI_SSID/FAN_*/SPD/...)
7. **iOS App Store**:https://apps.apple.com/app/lts-control/id6742149969
8. **当前固件版本**:1.2.1(2025-06-21 仓库创建,2026-05-30 最后 push)
9. **硬件**:V3 = ESP32-WROOM-32,V4 = ESP32-S3,Pro = V4 + 9g 舵机
10. **OTA URL**: `https://respooler.lts-design.com/Firmware/`

## 我之前 `/root/projects/LTSControl-Android/` 怎么办

❌ **不发布**(协议是猜的,包名/名字跟官方撞,MPL 精神上违规)
✅ **可作个人学习资产**(Compose + MVVM + Transport 抽象 + Navigation 模式)
✅ **改名为别的**(如 `RespoolerCompanion` 之类)且 **不用 LSP 官方协议**,走自己造的协议,标注 "Unofficial, not affiliated with LTS Design"

详见 `00-SUMMARY.md` 末尾的"🆚 对比我自己的工程"一节。

## 法律红线(给自己提个醒)

如果未来真要做 Respooler 兼容客户端:
- ⚠️ **不可** 用 "LTS Control" 名字(官方同名)
- ⚠️ **不可** 用 `com.lts.*` 包名 / `de.ltsdesign.*` 包名
- ⚠️ **不可** 复制 LTS 官方 Android 的 Kotlin 文件改个名字(MPL 禁止)
- ⚠️ **不可** 用 LTS 的 logo / 商标作为应用 icon
- ✅ **可以** 读 LTS 仓库学习 + 自己重写协议(如果你愿意自己逆向 ESP32 固件)
- ✅ **可以** fork LTS 仓库本地改(改了部分还要 MPL-2.0)
- ✅ **可以** 用 LTS OTA 服务器(`respooler.lts-design.com`)的 firmware 给自己硬件烧固件(MIT)

最稳的路:**跟 LTS 作者 Lukas T. 打个招呼**,问 LTS 会不会接受社区版 app,或者直接给 LTS 提 PR 改进官方 Android。

## 关键时间线(给以后查日期用)

- 2025-06-21:LTS-Respooler 仓库创建(Lukas T. 开源硬件)
- 2025-10-11:LTS-Control-Android 仓库创建
- 2025-10-22:LTS-Control-Android 最后一次 push(目前 420KB,Kotlin)
- 2026-05-30:LTS-Respooler 最后 push(changelog 到 1.2.1)
- 2026-06-29:LTS-Control-Android "updated"(只是 metadata,无新提交)
- 2026-06-30:本笔记(我挖完所有 LTS 仓库)

---

**最后更新**:2026-06-30 23:14 CST · 用户会话编号 user-632588