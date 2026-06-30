# LTS Control Android — 官方源码学习笔记

> **来源**:https://github.com/LukasT03/LTS-Control-Android(LTS Design 作者 Lukas T. 的官方仓库)
> **License**:MPL-2.0(Mozilla Public License)
> **本地副本**:`./lts-official-android/`(152KB,20 个关键文件)
> **文档编写时间**:2026-06-30 23:01 CST

## ⚠️ 法律与道德声明

**本笔记仅供学习研究,不构成重新实现 LTS Respooler 控制协议的依据。**
**MPL-2.0 是 copyleft 但仅限文件级**:
- ✅ 可以研读、学习、引用思路
- ✅ 可以参考但不复制原文件直接用到自己的代码
- ✅ 可以 fork 后在自己的项目里改(改了的文件还要 MPL)
- ❌ 不要照搬原文件改个名发布(明显违反 MPL 精神)
- ❌ 不要用同包名 / 同应用名发布(冒名风险)

如果未来要写自己的 Respooler 控制 app:
1. 重新设计自己的 BLE 协议(可参考 JSON 形态但自己造)
2. 用自己的包名 / 应用名 / UI / 架构
3. **明确标注** "Unofficial, not affiliated with LTS Design",**别用 LTS 商标**

---

## 📂 官方仓库结构

```
LTS-Control-Android/
├── app/
│   ├── src/main/
│   │   ├── java/com/lts/control/
│   │   │   ├── MainActivity.kt                 ← Compose host,theme + LtsControlApp
│   │   │   ├── core/ble/
│   │   │   │   ├── BleConstants.kt             ← GATT UUID 集中地
│   │   │   │   ├── BleManager.kt               ← Android BLE API 封装(281 行)
│   │   │   │   ├── BleViewModel.kt             ← 连接/扫描/解析流
│   │   │   │   └── model/
│   │   │   │       ├── Commands.kt             ← BLE 出站命令(START/STOP/SET/...)
│   │   │   │       ├── DeviceState.kt          ← 设备运行状态枚举
│   │   │   │       ├── IncomingMessage.kt      ← 收到的消息(状态/事件)
│   │   │   │       └── StatusPayload.kt        ← 完整状态 JSON 反序列化(@Serializable)
│   │   │   ├── ui/
│   │   │   │   ├── LtsControlApp.kt            ← NavHost 容器
│   │   │   │   ├── screens/
│   │   │   │   │   ├── ConnectionScreen.kt     ← 扫描/配对
│   │   │   │   │   ├── ContentScreen.kt        ← 控制主界面(24KB!)
│   │   │   │   │   └── SettingsScreen.kt       ← 设置(25KB!包含 LED/Transfer/Fan/Motor/Servo/Home Position/AutoStop/Reference Time)
│   │   │   │   └── theme/{Color,Theme,Type}.kt
│   │   └── res/...
├── gradle/libs.versions.toml                  ← version catalog
└── LICENSE                                    ← MPL-2.0
```

### 包名:`com.lts.control`(不是 `com.example.ltscontrol`,官方在 release 配置里覆盖了)

### iOS / Web 对照

LTS Design 同时维护 3 套客户端,共享同一份 ESP32 固件:
- Android:`LukasT03/LTS-Control-Android`(Kotlin, MPL-2.0)
- iOS:`LukasT03/LTS-Control-iOS`
- Web:`LukasT03/LTS-Control-Web`(WebBluetooth,实测 host 在 lukast03.github.io/lts-web-control/,协议一致)

3 套客户端都是 ESP32 固件 + JSON over BLE 的薄包装。

---

## 🔌 BLE 协议核心(LTS 用 ESP32-Sketch 实现)

### GATT 配置

```kotlin
SERVICE_UUID      = "9E05D06D-68A7-4E1F-A503-AE26713AC101"
CHARACTERISTIC_UUID = "7CB2F1B4-7E3F-43D2-8C92-DF58C9A7B1A8"   // write + notify
ADVERTISED_NAME   = "esp32 PCB"
MTU               = 512
SCAN_MS           = 12_000
RECONNECT_DELAY   = 2_000
```

**一条 characteristic 兼顾 write + notify**(write 出站命令,notify 推入状态推送)。
**Advertised Name = "esp32 PCB"** —— 实际设备广播名就是这个,LTS 自己 logo 旁的小字。

### 协议格式

**所有 BLE payload = UTF-8 JSON 字符串**(不是二进制协议!)

**出站命令**(写):
```json
{"CMD":"START"}
{"CMD":"STOP"}
{"CMD":"PAUSE"}
{"CMD":"OTA"}
{"CMD":"WIFI_SCAN"}
{"CMD":"WIFI_CONNECT","SET":{"WIFI_SSID":"...","WIFI_PASS":"..."}}

// 设置参数(包在 SET 里)
{"SET":{"DIR":0}}
{"SET":{"LED":50}}
{"SET":{"USE_FIL":1}}
{"SET":{"POW":100}}       // 电机力度 80~120
{"SET":{"TRQ":0}}         // 力矩限制 0~3
{"SET":{"JIN":1}}         // 完成音效 0~3
{"SET":{"DUR":3600}}      // 参考时长(秒,80% 速度下)
{"SET":{"WGT":0}}         // 转料量 0=整盘 / 1=1kg / 2=0.5kg / 3=0.25kg
{"SET":{"SPD":85}}        // 速度 50~100 %
{"SET":{"HS":1}}          // 高速模式
{"SET":{"FAN_SPD":60}}    // 风扇 0~100
{"SET":{"FAN_ALW":0}}     // 风扇常开
```

**入站状态推送**(notify):
```json
{
  "STAT": "R",          // I/R/P/A/U/D (idle/running/paused/auto_stop/updating/done)
  "HAS_FIL": true,
  "USE_FIL": true,
  "PROG": 42.5,         // 0~100,Float
  "REM": 1800,          // 剩余秒
  "TEMP": 38,           // 芯片温度 °C
  "WIFI_SSID": "home-wifi",
  "WIFI_OK": true,
  "FW": "1.2.1",        // 固件版本
  "OTA_OK": true,

  "SPD": 85, "LED": 50, "DIR": 0, "POW": 100, "TRQ": 0,
  "WGT": 0, "DUR": 3600, "HS": false,

  "FAN_SPD": 60, "FAN_ON": true, "FAN_ALW": false,

  "SSID_LIST": ["home", "lab", "guest"],
  "WIFI_CONN_RESULT": true
}
```

### 设置 / 状态字段速查表(对应 Web HTML UI)

| HTML 控件 | 命令 / 字段 | 范围 | 默认 |
|---|---|---|---|
| Speed slider | `{"SET":{"SPD":..}}` | 50~100 | 85 |
| LED Brightness slider | `{"SET":{"LED":..}}` | 0~100 | 50 |
| Transfer Amount select | `{"SET":{"WGT":..}}` | 0=整盘,1=1kg,2=0.5kg,3=0.25kg | 0 |
| Use Filament Sensor | `{"SET":{"USE_FIL":0\|1}}` | bool | 1 |
| Completion Sound select | `{"SET":{"JIN":..}}` | 0=off,1=simple,2=gliss,3=sw | 1 |
| Servo Calibrate | (modal,内部命令) | - | - |
| Step Distance | `{"SET":{...}}` | mm | 1.75 |
| Home Position select | `{"SET":{...}}` | R/L | R |
| Motor Strength stepper | `{"SET":{"POW":..}}` | 80~120 | 100 |
| Change Direction | `{"SET":{"DIR":0\|1}}` | bool | 0 |
| High-Speed | `{"SET":{"HS":0\|1}}` | bool | 0 |
| Auto-Stop Sensitivity | `{"SET":{"TRQ":0..3}}` | 0=off,1=low,2=med,3=high | 0 |
| Fan Speed slider | `{"SET":{"FAN_SPD":..}}` | 10~100 | 60 |
| Fan Always On | `{"SET":{"FAN_ALW":0\|1}}` | bool | 0 |
| Reference Time | `{"SET":{"DUR":..}}` | 秒 | - |
| Wi-Fi Scan | `{"CMD":"WIFI_SCAN"}` → `SSID_LIST` 字段回 | - | - |
| Wi-Fi Connect | `{"CMD":"WIFI_CONNECT","SET":{...}}` | - | - |
| OTA | `{"CMD":"OTA"}` | - | - |

---

## 🏗 Android 架构模式

### 层次

```
MainActivity (ComponentActivity)
└── LtsControlApp (NavHost + Theme)
    ├── ConnectionScreen (scan UI)
    ├── ContentScreen (主控制 24KB,Composable 多卡片)
    └── SettingsScreen (25KB,所有参数 sliders/selects)

BleViewModel (StateFlow)
├── connectionState: ConnectionState
├── status: StatusPayload?
├── messages: SharedFlow<IncomingMessage>
└── send(commands: ByteArray) → BleManager

BleManager (BLE API 封装)
└── Android BluetoothLeScanner / BluetoothGatt
```

### 状态流

- `ConnectionState`:Sealed class — `Disconnected`, `Scanning`, `Connecting`, `Connected`, `Disconnecting`
- `DeviceState`:7 状态 enum — `IDLE / RUNNING / PAUSED / AUTO_STOP / UPDATING / DONE / ERROR`
- `StatusPayload`:`@Serializable`,Json ignoreUnknownKeys = true,字段全 nullable

### JSON 编解码
- 出站:`Commands.kt` 用 `kotlinx.serialization.json` 手写 builder
- 入站:`StatusPayload.kt` 是 `@Serializable data class`,全字段 nullable + `ignoreUnknownKeys = true`
- 用 `kotlinx-serialization-json`,**不引入 Gson/Moshi**

---

## 🎨 UI 结构(ContentScreen.kt 24KB 拆解)

- 上方:**状态药丸**(Connection / Filament icon + 副标题)
- 中部:**设备图**(`InfoCard`,带版本切换按钮 → 在 V4 / Pro 间切换)
- 中下:**进度条 + 状态文字 + 剩余时间**(三列 grid:百分比 | 状态 | 时间)
- 底部:**Start / Stop 按钮**(各 50% 宽)
- **独立 Speed 卡片**:全局速度调节 slider

SettingsScreen(25KB)有:
- LED brightness slider
- Transfer Amount select
- Use Filament Sensor toggle
- Completion Sound select
- Servo Calibration 按钮 + Step Distance stepper + Home Position select(**只在 PRO 板** — `servoSettingsGroup` 带 overlay 禁用)
- Motor Strength stepper
- Change Direction / High-Speed toggles
- Auto-Stop Sensitivity select
- Fan Speed slider + Fan Always On toggle
- Reference Time stepper(参考时长,影响 REM 计算)

---

## 🆚 对比我自己的工程

我昨晚的 `/root/projects/LTSControl-Android/` 是**瞎子摸象**版:

| 项 | LTS 官方 | 我昨夜的(可以扔了) |
|---|---|---|
| BLE UUID | ✅ 已知 | ❌ 不知道,写不出来 |
| 协议 | ✅ JSON over BLE | ❌ MockTransport 假装 |
| 设备状态 | ✅ 7 状态 enum | ❌ 我猜了 IDLE/RUNNING/PAUSED/3 状态 |
| 命令集 | ✅ 完整 14 个 SET + 5 个 CMD | ❌ 只 start/stop/pause/resume |
| 设置字段 | ✅ 20+ 字段全覆盖 | ❌ 4 个 mock slider |
| Servo / AutoStop / Home Pos / Direction / HS | ✅ 都有 | ❌ 没有 |
| Wi-Fi 配网 | ✅ Modal 流程 | ❌ 没有 |
| OTA | ✅ 入口 | ❌ 没有 |
| Variant 切换(V4 / Pro) | ✅ Modal | ❌ 没有(我猜是 Pro) |
| 包名 | `com.lts.control` | `de.ltsdesign.android.control` |
| License | MPL-2.0 | 未选 |

**结论**:我昨夜的工程**只是 Compose UI 模板 + MVVM 脚手架**,没有 LTS 协议,等于玩具。如果要真做,必须重新基于官方仓库学习。

---

## 📋 学到什么(对我自己 Compose 学习有用)

1. **`kotlinx.serialization` over Gson/Moshi** —— 体积小、Kotlin-first、ignoreUnknownKeys 优雅
2. **`MutableSharedFlow` + `onBufferOverflow = DROP_OLDEST`** 处理 BLE notify 突发数据
3. **单一 characteristic 同时 read/write/notify** 比拆三条更省 GATT 表
4. **MTU 512** 是 ESP32 默认上限,装满一个写
5. **ScanFilter by Service UUID + Advertised Name** 双保险,避免匹配到别的 ESP32
6. **`StatusPayload` 全字段 nullable + `ignoreUnknownKeys`** —— ESP32 固件升级加新字段不破坏老客户端
7. **`scanRecord?.serviceUuids` vs `d.name`** —— 后者在某些 OEM 上延迟到达,UUID 列表更可靠
8. **Sealed class for ConnectionState,enum for DeviceState** —— 7 状态用 enum 即可,加上文本回退 for 兼容性

---

## 🔗 相关链接

- Android:https://github.com/LukasT03/LTS-Control-Android
- iOS:https://github.com/LukasT03/LTS-Control-iOS
- Web:https://github.com/LukasT03/LTS-Control-Web
- Firmware:https://github.com/LukasT03/LTS-Respooler
- Web Flasher:https://github.com/LukasT03/LTS-Web-Flasher
- 设计公司:https://lts-design.com
- LTS 作者 GitHub:https://github.com/LukasT03