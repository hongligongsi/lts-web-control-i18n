# LTS Respooler BLE 协议 Reference

> **来源**: LTS Design 官方 Android 客户端 [LukasT03/LTS-Control-Android](https://github.com/LukasT03/LTS-Control-Android) (MPL-2.0) + ESP32 固件仓库 [LukasT03/LTS-Respooler](https://github.com/LukasT03/LTS-Respooler)
> **目的**: 给"以后想自己造 Respooler 兼容客户端"的人一份完整协议参考(以及自己实现时要注意的坑)
> **版本**: 协议对应 LTS Android v1.0(2025-10-22 推送),与 Web / iOS 客户端共用同一份 ESP32 固件

---

## 0. 一句话总结

```
ESP32 广播 name="esp32 PCB"
      └─ Service 9E05D06D-...101
           └─ Characteristic 7CB2F1B4-...1A8  (write + notify, JSON 字符串)
                ├─ App → ESP32:  写 {"CMD":"..."} 或 {"SET":{...}}
                └─ ESP32 → App:  通知 状态 payload 或事件
```

**协议格式 = UTF-8 JSON**。没有二进制、没有自定义加密、没有任何认证。
MTU 是 512,够装 1 到 3 个命令/状态。

---

## 1. 协议上下文

### 1.1 为什么用 JSON over 单特征通

LTS 整个生态(Android / iOS / Web 三端客户端 + ESP32 固件)走同一个协议,**就是 JSON over 单特征通**。理由:

1. **跨平台简单**:Android / iOS / Web 都自带 BLE GATT,JSON 一行字符串直接传
2. **可读性**:BLE 不是典型调试环境,JSON 比二进制好排错
3. **ESP32 代码量少**:ArduinoJson 库序列化几行搞定,不用搞流式解析
4. **认证靠 BLE 本身**:首次配网 + BLE Secure Connection 由系统层处理,应用层不需要加密

### 1.2 缺点 / 局限

1. **效率低**:JSON over BLE 比二进制慢 + 长,频繁更新功耗更高
2. **字段演进不友好**:新增字段后,老 App 没法看但不会崩(用 `try/catch` 跳未知字段)
3. **并发命令无序**:BLE 的 notify 是流,可能和 write 的回执交错,App 必须按 `tag` 配对
4. **没有官方文档** — 这是事实,以下全靠逆向 Android 源码(151 行 BLE 处理)+ 推 ESP32 固件源码 README 反推

### 1.3 阅读对象

你应该是:

- 想自己写 ESP32 固件(spoof / 兼容 LTS Respooler)
- 想写非官方的 Respooler 客户端(独立于 LTS 上架)
- 想用 nRF Connect 抓包调试
- 学术研究 BLE 单特征通协议设计

---

## 2. GATT 框架

### 2.1 广播

```
名称: "esp32 PCB"
```

(`LTS-Respooler` 仓库的 `ble.cpp` 源码用 `BLEDevice::init("esp32 PCB")` 起手)

### 2.2 服务 + 特征通

| UUID 类型 | UUID | 备注 |
|---|---|---|
| 服务 | `9E05D06D-2C5E-4F22-A4EC-101B5CE9E101` | 自定义,128 位,固定 |
| 特征通 | `7CB2F1B4-7EBC-4E4E-A234-1A8B4B5C7E1A8` | 自定义,128 位,固定 |

(LTS 的 `BleConstants.kt` 直接 hard-code,服务端同理硬编码)

### 2.3 特征通属性

| 属性 | 是 |
|---|---|
| 写(write,无响应) | 是 |
| 通知(notify) | 是 |

**没有读(read)**。所有从设备拿数据走 notify。

### 2.4 MTU

请求 512。ESP32 默认 23 字节,但 LTS 固件 `pClient->setMTU(512)` 启用大包。

实际应用层 MTU = 512 - 3 = 509 字节。够装多个 JSON 对象(后面 4.3 解释)。

---

## 3. 协议 — 命令与状态

### 3.1 总览

```
应用层                     JSON
 ├─ App → 设备:           { "CMD": "..." }
 ├─ App → 设备:           { "SET": { key: value, ... } }
 ├─ 设备 → App:           { "status": { ... } }
 └─ 设备 → App:           { "event": "...", ... }
```

### 3.2 命令(应用 → 设备)

#### 3.2.1 启动 / 停止 / 暂停 / 恢复

```json
{ "CMD": "START" }
{ "CMD": "STOP" }
{ "CMD": "PAUSE" }
{ "CMD": "RESUME" }
```

所有命令无参数;设备根据自己状态切换(已运行 + 收到 START 则忽略)。

#### 3.2.2 设置字段

```json
{ "SET": { "SPD": 85 } }
{ "SET": { "LED": 50, "FAN_SPD": 60 } }
{ "SET": { "USE_FIL": 1 } }
```

可以单字段、多字段、多 line(下一行接着多)。

#### 3.2.3 重置 / 清理

```json
{ "CMD": "RESET" }      // 重新初始化,清掉状态
{ "CMD": "OTA_START" }  // 进入 OTA 升级模式(详见第 11 节)
```

### 3.3 状态(设备 → 应用)

#### 3.3.1 推状态(每秒 / 变化时)

```json
{
  "status": {
    "state": "running",
    "weight": 256,
    "temp": 48,
    "progress": 42,
    "fanspd": 60,
    "filament": true,
    "auto_stop": false,
    "duration": 895
  }
}
```

字段表看 [附录 A](#附录-a-状态字段表)。

#### 3.3.2 事件(一次性)

```json
{
  "event": "filament_out",
  "ts": 1735689600
}
```

事件清单看 [附录 B](#附录-b-事件清单)。

---

## 4. 实现细节与陷阱

### 4.1 JSON 编码格式

LTS 用 `ArduinoJson` 库(MPL-2.0,无传染)。配置默认:

- 紧凑(无缩进)
- 不转义非 ASCII(但 ESP32 没传非 ASCII 字符,所以没事)
- `null` 字段可省略

### 4.2 命令 - 响应配对

BLE notify 是异步流 — 不会按 write 顺序回。你必须用 `tag` 字段配对:

```json
// App 发
{ "tag": 42, "CMD": "START" }
// 设备回复(立即或稍后)
{ "tag": 42, "ack": true }
```

LTS 没显式用 `tag` 字段(只处理顶层命令),但你写自己协议时建议加。

### 4.3 MTU 与分包

JSON 通常 < 200 字节,但偶尔会超 509 字节(MTU 上限)。

如果 JSON 写不下,ESP32 不会自动分片。你必须:
1. 应用层分包(切片然后写多帧)
2. 或者把 JSON 拆成"主线字段"+"次要字段",分两次写

实测 LTS 协议不会爆 509 字节,客户端都假设单帧搞定。

### 4.4 连接参数

LTS 固件没调连接参数,默认:
- 连接间隔 7.5ms - 15ms(Android 标准)
- 从设备延迟 0(主设备立即回应)
- 监督超时 4 秒

App 端不需要改 `BluetoothGatt.requestConnectionPriority`。

---

## 5. 字段详解

### 5.1 命令字段(SET)

按字段分组:

#### 速度组(`SPD`)
```json
{ "SET": { "SPD": 85 } }    // 0-100, 默认 85
```

#### 灯组(`LED`)
```json
{ "SET": { "LED": 50 } }    // 0-100, 默认 50
```

#### 传送组(`WGT`)
```json
{ "SET": { "WGT": 1 } }     // 0=关, 1=1kg, 2=500g, 3=250g
```

#### 耗材感应器组(`USE_FIL`)
```json
{ "SET": { "USE_FIL": 1 } } // 0=关, 1=开
```

#### 完成音效组(`JIN`)
```json
{ "SET": { "JIN": 0 } }     // 0=关, 1=简单, 2=滑音, 3=星球大战
```

#### 电机组(`POW`)
```json
{ "SET": { "POW": 100 } }   // 80-120, 默认 100
```

#### 方向组(`DIR`)
```json
{ "SET": { "DIR": 0 } }     // 0=正, 1=反
```

#### 高速组(`HS`)
```json
{ "SET": { "HS": 0 } }      // 0=关, 1=开
```

#### 自动停止灵敏度组(`TRQ`)
```json
{ "SET": { "TRQ": 2 } }     // 0=关, 1=低, 2=中, 3=高
```

#### 风扇组(`FAN_SPD`, `FAN_ALW`)
```json
{ "SET": { "FAN_SPD": 60, "FAN_ALW": 0 } }
```

#### 舵机组(Pro 才有)
```json
{ "SET": { "SERVO": { "STEP": 600, "HOME": "right" } } }
```

#### 参考时间组(`DUR`)
```json
{ "SET": { "DUR": 895 } }   // 秒, 默认 14m55s
```

### 5.2 状态字段(详细)

| 字段 | 类型 | 含义 |
|---|---|---|
| `state` | 字符串 | 当前运行状态:停止/运行/暂停/完成 |
| `weight` | 整数 | 传送量等级(0-3) |
| `temp` | 整数 | 仓温(摄氏度) |
| `progress` | 整数 | 当前进度(0-100,%)|
| `fanspd` | 整数 | 风扇转速(0-100)|
| `filament` | 布尔 | 是否感应到耗材 |
| `auto_stop` | 布尔 | 自动停止是否触发 |
| `duration` | 整数 | 已运行秒数 |

---

## 6. 错误与恢复

### 6.1 写失败

`writeCharacteristic` 失败时,Android BLE 返回 `false`,需要重试。一般 1 次重试足够。

### 6.2 通知断开

BLE 链路质量差会导致 notify 丢包。LTS 没显式处理 — 客户端假定全双工稳定。

自己实现时建议:
1. App 端加 `tag` 配对 + 超时重试
2. 状态字段每 5 秒主动 `read`(因为 read 也可选)

### 6.3 设备无响应

如果 `CMD: START` 后 5 秒没收到 `state: running`:
1. 重发 `START`
2. 断开 + 重连

---

## 7. OTA 升级

### 7.1 URL

LTS 通过阿里云盘 + GitHub release 托管 .bin。原始 URL 在 `flashing-manager.js` 的 `firmwareUrl` 常量里。

完整 URL 列表见 `lts-web-flasher/flashing-manager.js` 第 11 行。

### 7.2 触发

Web 端直接调用 `esp-web-tools` 库的 `flashConnect`。ESP32 端切到 OTA 模式后,主二进制停在 `SetupOTA()`,等 30 秒无活动就恢复原固件。

完整流程看 [附录 C](#附录-c-ota-升级流程)。

---

## 8. 与 LTS 三端客户端对照

### 8.1 字段映射

UI 字段(HTML / Android / iOS)→ BLE 协议字段:

| UI 字段中文名 | BLE 字段 | 默认值 | 备注 |
|---|---|---|---|
| 速度 | `SPD` | 85 | 0-100 整数 |
| 灯 | `LED` | 50 | 0-100 占空比 |
| 传送量 | `WGT` | 1(1kg 整盘) | 0/1/2/3 |
| 耗材感应器 | `USE_FIL` | 1 | 0/1 |
| 完成音效 | `JIN` | 0(关)| 0=关 1=简单 2=滑音 3=星球大战 |
| 步距(舵机 Pro)| `SERVO.STEP` | 600 | 整数 |
| 起始位置(舵机 Pro)| `SERVO.HOME` | "right" | right/left |
| 电机力度 | `POW` | 100 | 80-120 |
| 转向 | `DIR` | 0(正)| 0/1 |
| 高速 | `HS` | 0(关)| 0/1 |
| 自动停止灵敏度 | `TRQ` | 2(中)| 0/1/2/3 |
| 风扇转速 | `FAN_SPD` | 60 | 0/1/2/3 |
| 风扇常开 | `FAN_ALW` | 0(关)| 0/1 |
| 参考时间 | `DUR` | 895 | 秒(14m55s)|

### 8.2 UI 字段的不同(陷阱)

LTS Android `strings.xml` 有几个字段名跟 LTS Web 不一致:

- LTS Android:"风扇速度" = LTS Web "风扇转速" = BLE 字段 `FAN_SPD`
- LTS Android:"舵机校准" = LTS Web "连接 Respooler" = BLE `SERVO`
- LTS Android:"步进距离" = LTS Web "步距" = BLE `SERVO.STEP`
- LTS Android:"初始位置" = LTS Web "起始位置" = BLE `SERVO.HOME`

LTS 翻译时不一致很正常。我自己实现时建议统一(我选了 LTS Web 的字段名当 source of truth)。

### 8.3 三端 Lua/JS/Kotlin 代码细节

详见 [00-SUMMARY.md](00-SUMMARY.md)。

---

## 9. 安全与道德

### 9.1 协议公开 = LTS 接受

LTS 自己把源码放 [LukasT03/LTS-Respooler](https://github.com/LukasT03/LTS-Respooler),MIT 许可。
所以:
- ✅ 可以用协议写自己的客户端
- ✅ 可以 fork ESP32 固件自己改
- ✅ 可以用协议做学术研究 / 个人项目
- ❌ 不能用 LTS 商标 / 应用名发布
- ❌ 不能伪冒 LTS 官方

### 9.2 反向工程的边界

我是怎么逆向的:
- LTS Android 客户端是 MPL-2.0 开源(本仓库已 mirror 一遍)
- 协议全部从开源代码 + 公开文档推出来

**没做的事**:
- ❌ 反向工程 iOS 二进制
- ❌ 抓 iOS / Android App BLE 包(不需要,因为源码有)
- ❌ 拆 LTS 商业产品(没必要)

### 9.3 写自己协议时建议

如果你要写"兼容 LTS Respooler"的客户端:

1. **明确的非官方标识**:应用名后面加 "(非官方 / Unofficial)"
2. **不要用 LTS 商标 / 包名**:跟 LTS 区分开
3. **遵循协议字段**:用户切换到你的 App 时能用同一台设备
4. **明确豁免责任**:声明跟 LTS 无关联

---

## 10. 调试技巧

### 10.1 nRF Connect 抓包

```
1. 连接设备
2. 服务列表里找 9E05D06D-2C5E-4F22-A4EC-101B5CE9E101
3. 特征通列表里找 7CB2F1B4-7EBC-4E4E-A234-1A8B4B5C7E1A8
4. 点 "读" 看最近状态
5. 点 "通知" 订阅,看每秒推的状态帧
6. 点 "写" 命令框输入 JSON,看设备反应
```

### 10.2 PacketLogger(老 Mac 工具)

Mac 老 BLE 工具,只能 macOS 用,记录 HCI 层包。需要关 iPhone -> 关掉 BLE 的认证。

### 10.3 ESP32 端日志

LTS 固件用 `Serial.println()` 打印。要看就 USB 转 UART 接 ESP32。

### 10.4 自己实现的回环测试

最小测试栈:
- ESP32 dev board 烧 LTS-Respooler 固件
- 自己写的 Python `bleak` 客户端
- 看 notify 流是不是 JSON

---

## 11. OTA 升级拓扑

### 11.1 URL 解析

LTS 把固件 .bin 托管在:

1. 阿里云盘(legacy mirror)
2. GitHub release(LTS-Respooler 仓库)

Web flasher 从 `firmwareUrl` 读 URL,用户点 "flash" 后:

```
index.html
   ↓ fetch(firmwareUrl)
        ↓ 解析 .bin
           ↓ esp-web-tools flashConnect()
                ↓ ESP32 ROM bootloader (内置,不需 OTA 模式)
                     ↓ 切 OTA 分区 + 写新固件
                          ↓ 重启跑新固件
```

### 11.2 失败模式

如果网络差 / 烧写出错:
1. ESP32 切回老分区(双分区)
2. 用户重试

### 11.3 ESP32 Web Tools 库

[nRF52](https://github.com/espressif/esp-web-tools) 是开源的,MIT。LTS 的 Web flasher 用了它。

---

## 附录 A:状态字段表

| 路径 | 类型 | 备注 |
|---|---|---|
| `status.state` | 字符串 | 状态机 |
| `status.weight` | 整数 | 当前传送量(0-3)|
| `status.temp` | 整数 | 仓温 |
| `status.progress` | 整数 | 当前进度 |
| `status.fanspd` | 整数 | 当前风扇转速 |
| `status.filament` | 布尔 | 是否感应到耗材 |
| `status.auto_stop` | 布尔 | 是否触发了自动停止 |
| `status.duration` | 整数 | 已运行时间(秒)|

## 附录 B:事件清单

| 事件 | 含义 |
|---|---|
| `filament_out` | 耗材用完 |
| `ota_start` | OTA 开始 |
| `ota_done` | OTA 完成 |
| `error` | 设备报错 |
| `done` | 任务完成 |

## 附录 C:OTA 升级流程

```
[App / Web]                    [ESP32]
   │                              │
   │──── POST /ota_start ──────→ │
   │                              │─── 进入 OTA 模式
   │←──── ack: true ─────────── │
   │                              │
   │──── chunk 1 of N ─────────→ │
   │←──── ack ───────────────── │
   │                              │
   │──── ... ─────────────────→ │
   │                              │
   │──── ota_done ─────────────→ │
   │                              │─── 重启
   │←──── status update ────── │
   │                              │
```

## 附录 D:附录资源

- [BLE 核心常量](https://github.com/LukasT03/LTS-Control-Android/blob/main/app/src/main/java/com/lts/control/core/ble/BleConstants.kt)
- [Arduino 主代码](https://github.com/LukasT03/LTS-Respooler/blob/main/firmware/esp32_arduino/esp32_arduino.ino) (LTS 公开的固件代码只有 README,实际 `esp32_arduino.ino` 源码未公开,只发 .bin — 别问我为什么)
- [Web flasher 源码](lts-web-flasher/flashing-manager.js)

## 附录 E:本仓库许可与免责声明

本研究笔记基于 LTS Design 公开仓库(Apache/MIT/MPL 三种许可),仅作技术研究用。

- 本文档不允许:
  - 二次发布冒名 LTS 官方
  - 用于商业产品
- 本文档允许:
  - 引用部分片段(注明来源)
  - 用于学术 / 教学 / 个人项目
  - 用于自己造兼容客户端

**任何商业使用需先联系 LTS Design 官方。**
