# LTS Respooler BLE 协议 Reference

> **来源**: LTS Design 官方 Android 客户端 `LukasT03/LTS-Control-Android` (MPL-2.0) + ESP32 固件仓库 `LukasT03/LTS-Respooler`
> **目的**: 给"以后想自己造 Respooler 兼容客户端"的人一份完整协议参考(以及自己实现时要注意的坑)
> **版本**: 协议对应 LTS Android v1.0(2025-10-22 push),与 Web / iOS 客户端共用同一份 ESP32 固件

---

## 0. 一句话总结

```
ESP32 广播 name="esp32 PCB"
      └─ Service 9E05D06D-...101
           └─ Characteristic 7CB2F1B4-...1A8  (write + notify, JSON 字符串)
                ├─ App → ESP32:  写 {"CMD":"..."} 或 {"SET":{...}}
                └─ ESP32 → App:  notify 状态 payload 或事件
```

**协议格式 = UTF-8 JSON**。没有二进制、没有自定义加密、没有任何认证。
MTU 512,够装 1~3 个命令/状态。

---

## 1. GATT 表

| 项 | UUID |
|---|---|
| Service | `9E05D06D-68A7-4E1F-A503-AE26713AC101` |
| Characteristic (write + notify) | `7CB2F1B4-7E3F-43D2-8C92-DF58C9A7B1A8` |
| CCC Descriptor (standard) | `00002902-0000-1000-8000-00805f9b34fb` |
| Advertised name | `esp32 PCB` |
| MTU | 512 |

**注意**:官方实现里 `writeChar` 和 `notifyChar` 是**同一个 characteristic**,这是 ESP32 NimBLE/Bluedroid 常见做法(用同一个 attr 但 properties 不同)。

### ScanFilter

```kotlin
val filter = ScanFilter.Builder()
    .setServiceUuid(ParcelUuid(SERVICE_UUID))
    .build()
val settings = ScanSettings.Builder()
    .setScanMode(ScanSettings.SCAN_MODE_LOW_LATENCY)
    .build()
scanner.startScan(listOf(filter), settings, scanCallback)
```

**双保险**:scanResult 里同时检查 `serviceUuids` 和 `deviceName`(OEM 实现差异,name 可能延迟到达)。

---

## 2. 写命令 (App → ESP32)

### 2.1 命令格式

所有命令都是顶层带 `CMD` 或 `SET` 的 JSON object:

```json
{"CMD":"<COMMAND_NAME>"}
{"CMD":"<COMMAND_NAME>","SET":{...}}
{"SET":{...}}
```

### 2.2 完整命令列表

| 字段 | 类型 | 范围 / 默认 | 说明 |
|---|---|---|---|
| `CMD="START"` | — | — | 开始转料 |
| `CMD="STOP"` | — | — | 停止 |
| `CMD="PAUSE"` | — | — | 暂停 |
| `CMD="OTA"` | — | — | 触发 OTA 升级 |
| `CMD="WIFI_SCAN"` | — | — | 触发 WiFi 扫描,结果通过 `SSID_LIST` 推回 |
| `CMD="WIFI_CONNECT"` | + `SET.WIFI_SSID` + `SET.WIFI_PASS` | string | 连接指定 WiFi |

| SET 字段 | 类型 | 范围 | 默认 | UI 对应 |
|---|---|---|---|---|
| `SPD` | int | 50~100 | 85 | Speed slider |
| `LED` | int | 0~100 | 50 | LED Brightness |
| `WGT` | int | 0=整盘 / 1=1kg / 2=0.5kg / 3=0.25kg | 0 | Transfer Amount |
| `USE_FIL` | 0\|1 | bool | 1 | Use Filament Sensor |
| `JIN` | int | 0=Off / 1=Simple / 2=Gliss / 3=Star Wars | 1 | Completion Sound |
| `DIR` | 0\|1 | bool | 0 | Change Direction |
| `POW` | int | 80~120 | 100 | Motor Strength |
| `TRQ` | int | 0=Off / 1=Low / 2=Med / 3=High | 0 | Auto-Stop Sensitivity |
| `DUR` | int | 秒(reference time @ 80% speed) | - | Reference Time |
| `HS` | 0\|1 | bool | 0 | High-Speed |
| `FAN_SPD` | int | 0~100(实际 Web UI 显示 10~100) | 60 | Fan Speed |
| `FAN_ALW` | 0\|1 | bool | 0 | Fan Always On |

**注意字段缩写**:
- `POW` 不是 `PWR` —— 这是 LTS 固件里的实际缩写
- `TRQ` 不是 `TORQUE` —— 同上
- `JIN` 不是 `JINGLE` —— 同上
- `FAN_ALW` 不是 `FAN_ALWAYS` —— 同上

### 2.3 例子

```bash
# 开始
echo -n '{"CMD":"START"}' | nc ...

# 速度 90
echo -n '{"SET":{"SPD":90}}' | nc ...

# 高速 + 风扇 80 + 风向反向
echo -n '{"SET":{"HS":1,"FAN_SPD":80,"DIR":1}}' | nc ...

# 连 WiFi
echo -n '{"CMD":"WIFI_CONNECT","SET":{"WIFI_SSID":"home","WIFI_PASS":"secret"}}' | nc ...
```

---

## 3. 状态推送 (ESP32 → App)

ESP32 在状态变化时通过 notify 推 JSON object。LTS 客户端把它们分成 4 类(`IncomingMessage` sealed interface):

```kotlin
sealed interface IncomingMessage {
    data class Status(payload: StatusPayload): IncomingMessage
    data class WifiScan(ssids: List<String>): IncomingMessage
    data class WifiConnectResult(ok: Boolean): IncomingMessage
    data class OtaResult(ok: Boolean): IncomingMessage
    data class Raw(json: String): IncomingMessage
}
```

**路由规则**(在 `handleIncoming()`):
- 包含 `SSID_LIST` 字段 → `WifiScan`
- 包含 `WIFI_CONN_RESULT` 字段 → `WifiConnectResult`
- 仅含 `OTA_OK` 字段(且只有这一个) → `OtaResult`
- 其他 → `Status`(完整 StatusPayload)

### 3.1 完整状态推送(StatusPayload)

```json
{
  "STAT": "R",        // 设备状态(见 3.2)
  "HAS_FIL": true,    // 是否检测到耗材
  "USE_FIL": true,    // 是否启用耗材传感器
  "PROG": 42.5,       // 进度 0~100(Float)
  "REM": 1800,        // 剩余秒
  "TEMP": 38,         // 芯片温度 °C
  "WIFI_SSID": "home",
  "WIFI_OK": true,
  "FW": "1.2.1",      // 固件版本
  "OTA_OK": true,

  "SPD": 85, "LED": 50, "DIR": 0, "POW": 100,
  "TRQ": 0, "WGT": 0, "DUR": 3600, "HS": false,
  "FAN_SPD": 60, "FAN_ON": true, "FAN_ALW": false,

  "SSID_LIST": ["home","lab"],       // 仅在 WIFI_SCAN 后出现
  "WIFI_CONN_RESULT": true            // 仅在 WIFI_CONNECT 后出现
}
```

**重要字段**(用于 UI 渲染):
- `STAT`:核心,设备运行状态
- `PROG` + `REM`:进度条 + 剩余时间
- `TEMP`:温度(只显示芯片,无热端/床温)
- `HAS_FIL`:耗材检测
- `FW`:固件版本(用于显示在设备卡片上)
- `*`(所有 SET 字段回显):用于同步 UI 状态

### 3.2 设备状态(STAT 字段)

| Char | DeviceState enum | 含义 |
|---|---|---|
| `I` | IDLE | 待机 |
| `R` | RUNNING | 运行中 |
| `P` | PAUSED | 已暂停 |
| `A` | AUTO_STOP | 力矩自动停止(转不动了) |
| `U` | UPDATING | OTA 中 |
| `D` | DONE | 完成 |
| 其他 | ERROR | 异常 |

**容错**:官方 `fromLooseString()` 也接受 "idle"/"running"/"paused" 等小写文本,用于 iOS 旧版协议兼容。

### 3.3 事件型 payload(单独处理)

```json
// WiFi 扫描结果
{"SSID_LIST":["home","lab","guest"]}

// WiFi 连接结果
{"WIFI_CONN_RESULT":true}

// OTA 结果
{"OTA_OK":true}
```

---

## 4. 状态机(ConnectionState)

```kotlin
sealed interface ConnectionState {
    data object Disconnected
    data object Scanning
    data object Connecting
    data object ConnectedDiscovering   // 连上 GATT,等服务发现
    data object Ready                  // services 发现完,MTU 设好,notifications on
    data object Disconnecting
    data class Error(val message: String)
}
```

### 状态转移

```
                    ┌─────────────────────────────┐
                    │  Disconnected (initial)    │
                    └──────────────┬──────────────┘
                                   │ startScan()
                                   ▼
                          ┌────────────────┐
                          │   Scanning     │──── timeout (12s) ──→ Disconnected
                          └────────┬───────┘
                                   │ 找到 device
                                   ▼
                          ┌────────────────┐
                          │  Connecting    │
                          └────────┬───────┘
                                   │ STATE_CONNECTED
                                   ▼
                          ┌────────────────────────┐
                          │ ConnectedDiscovering   │──── discover fail ──→ Error
                          └────────┬───────────────┘
                                   │ services OK + ch OK
                                   ▼
                          ┌────────────────┐
                          │     Ready      │ ← 用户可以 send/start/stop...
                          └────────────────┘

任意时刻:
  - STATE_DISCONNECTED → 2s 后自动 reconnect(device 不为 null)
  - 用户调 disconnect() → Disconnecting → Disconnected
  - GATT 错误 → Error(message) → 2s 后 reconnect
```

---

## 5. Android 实现关键代码(LTS 官方)

### 5.1 Enable notification(BleManager.onServicesDiscovered)

```kotlin
val service = gatt.getService(BleConstants.SERVICE_UUID)
val ch = service?.getCharacteristic(BleConstants.CHARACTERISTIC_UUID)
writeChar = ch
notifyChar = ch

// 关键:MTU 必须先 request,不然默认 23 字节
gatt.requestMtu(BleConstants.REQUESTED_MTU)  // 512

// 关键:写 CCC descriptor 开启 notify
val ccc = ch.getDescriptor(UUID.fromString("00002902-0000-1000-8000-00805f9b34fb"))
gatt.setCharacteristicNotification(ch, true)
if (ccc != null) {
    ccc.setValue(BluetoothGattDescriptor.ENABLE_NOTIFICATION_VALUE)
    gatt.writeDescriptor(ccc)
}
```

### 5.2 写命令

```kotlin
fun send(bytes: ByteArray) {
    val g = gatt ?: return
    val ch = writeChar ?: return
    ch.writeType = BluetoothGattCharacteristic.WRITE_TYPE_DEFAULT
    ch.value = bytes
    g.writeCharacteristic(ch)
}
```

### 5.3 接收通知 → JSON 解析

```kotlin
override fun onCharacteristicChanged(gatt: BluetoothGatt, ch: BluetoothGattCharacteristic) {
    val text = ch.value.toString(Charset.forName("UTF-8"))
    handleIncoming(text)
}

private fun handleIncoming(jsonText: String) {
    val element = json.parseToJsonElement(jsonText)
    if (element is JsonObject) {
        when {
            "SSID_LIST" in element -> emit(WifiScan(...))
            "WIFI_CONN_RESULT" in element -> emit(WifiConnectResult(...))
            "OTA_OK" in element && element.size == 1 -> emit(OtaResult(...))
            else -> {
                val payload = json.decodeFromJsonElement(StatusPayload.serializer(), element)
                _status.value = payload
            }
        }
    }
}
```

**注意**:
- `STATUS` JSON **是部分更新**,不是全量推送。ESP32 只发变化的字段。要存全量必须客户端自己 merge。
- StatusPayload 全部字段 nullable + `ignoreUnknownKeys = true`,ESP32 固件加新字段不破坏老客户端。

### 5.4 JSON 库选择

LTS 用 **`kotlinx-serialization-json` 1.9.0**,**不**用 Gson/Moshi。

理由(经验):
- Kotlin-first,序列化基于 `@Serializable`
- `ignoreUnknownKeys = true` 一行解决向前兼容
- `isLenient = true` 允许非严格 JSON(ESP32 可能偶尔发畸形)
- 体积比 Gson 小很多

```kotlin
private val json = Json { ignoreUnknownKeys = true; isLenient = true }
```

---

## 6. 自动重连

GATT 连接丢失时,2 秒后重连(只重连最近一次的 device):

```kotlin
override fun onConnectionStateChange(gatt: BluetoothGatt, status: Int, newState: Int) {
    when (newState) {
        BluetoothProfile.STATE_DISCONNECTED -> {
            _connectionState.value = ConnectionState.Disconnected
            scope.launch {
                delay(BleConstants.RECONNECT_DELAY_MS)  // 2000ms
                device?.let { connect(it) }
            }
        }
        BluetoothProfile.STATE_CONNECTED -> {
            _connectionState.value = ConnectionState.ConnectedDiscovering
            gatt.discoverServices()
        }
    }
}
```

---

## 7. ViewModel 转换(派生状态)

ViewModel 用 Kotlin Flow `.map() + .stateIn()` 派生 UI 用状态:

```kotlin
val progressBarValue: StateFlow<Float> = mgr.status
    .map { s ->
        val p = s?.progressPercent ?: 0f
        val state = s?.deviceState ?: DeviceState.IDLE
        // UX 规则:IDLE 时进度条强制 0
        if (state == DeviceState.IDLE) 0f else p.coerceIn(0f, 100f)
    }
    .stateIn(viewModelScope, SharingStarted.Eagerly, 0f)
```

**UX 规则**(来自 iOS LTS Control 的经验,被 LTS 作者抄到 Android):
- IDLE → 进度条 = 0
- DONE → 进度条 = 100
- PAUSED / RUNNING → 进度条 = PROG
- AUTO_STOP / UPDATING / ERROR → 进度条 = PROG(冻结)

---

## 8. Android 权限

AndroidManifest.xml 必须包含:

```xml
<uses-permission android:name="android.permission.BLUETOOTH" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN"
                 android:usesPermissionFlags="neverForLocation"
                 tools:targetApi="s" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-feature android:name="android.hardware.bluetooth_le" android:required="true" />
```

**Android 版本矩阵**:
| 版本 | 行为 |
|---|---|
| < API 31 (Android 12) | 旧权限 `BLUETOOTH` + `BLUETOOTH_ADMIN` + 位置权限 |
| ≥ API 31 | 新权限 `BLUETOOTH_SCAN` / `BLUETOOTH_CONNECT`,位置可省(用 `neverForLocation`) |
| ≥ API 33 | 不需要位置权限(用 `neverForLocation` flag) |

⚠️ 注意:`usesPermissionFlags="neverForLocation"` 让 Android 12+ 不用向用户请求位置权限 —— 否则用户装你这个 app 时会看到一个"扫描蓝牙需要位置权限"的弹窗。

---

## 9. 已知坑 / 注意事项

### 9.1 `useFilamentSensor` 是 boolean,序列化时容易错
- 命令字段叫 `USE_FIL`,int 0/1
- 状态字段叫 `USE_FIL`,boolean(!!)和 `HAS_FIL`(bool)在 StatusPayload 里都是 boolean

```kotlin
@SerialName("USE_FIL") val useFilamentSensor: Boolean? = null
@SerialName("HAS_FIL") val hasFilament: Boolean? = null
```

### 9.2 `progressPercent` 是 Float 不是 Int
ESP32 发的是小数(LTS 作者留了 `42.5` 这种),UI 显示和动画用 0.0~100.0。

### 9.3 StatusPayload 不是全量推送
- ESP32 推的是 partial update
- 客户端不能用 `status: StateFlow<StatusPayload?>` 当唯一真源(?)
- ⚠️ LTS 官方 Android 直接 `_status.value = payload`,**没有 merge** —— 这是 LTS 的简化设计,实际会有"刚改 SPD,UI 没看到 SPD 变化"的小问题
- 如果你想要严谨行为,需要客户端自己 merge:用 `current.copy(spd = new.spd ?: current.spd)`

### 9.4 模拟器不能用 BLE
LTS 注释:`Auf echten Geräten testen (Emulator unterstützt kein BLE)`。
要测试 BLE 必须真机或外接 USB BLE dongle(走 HCI)。

### 9.5 WiFi/OTA 是阻塞操作
`WIFI_CONNECT` / `OTA` 之后 ESP32 不再响应普通 BLE notify(它忙着连 WiFi 或写 flash)。
发完这些命令后,客户端要准备"短期收不到通知"。

### 9.6 Advertised name 是 "esp32 PCB",会撞名
很多 ESP32 dev 板默认 name 就是这个。如果你附近有别的 ESP32 跑同一固件,scan 时会撞。
解决办法:**主要靠 `setServiceUuid` filter**,name 是 fallback。

### 9.7 没有安全认证
任何人都能连你的 Respooler,改 SPD/POW,触发 OTA。
这是 LTS Design 的取舍(易用性 > 安全)。**生产环境应该加 BLE pairing + encrypt**。

---

## 10. Web 版差异(LTS Web Control)

Web 走 WebBluetooth API,核心流程跟 Android 一致,但 API 形状不同:

```js
// webble-manager.js(推断,未抓)
const device = await navigator.bluetooth.requestDevice({
    filters: [{ services: ['9e05d06d-68a7-4e1f-a503-ae26713ac101'] }],
    optionalServices: ['7cb2f1b4-7e3f-43d2-8c92-df58c9a7b1a8']
});
const server = await device.gatt.connect();
const service = await server.getPrimaryService('9e05d06d-...');
const char = await service.getCharacteristic('7cb2f1b4-...');
await char.startNotifications();
char.addEventListener('characteristicvaluechanged', (ev) => {
    const text = new TextDecoder().decode(ev.target.value);
    handleIncoming(text);  // JSON.parse → 路由到 Status/WifiScan/...
});

// 写
await char.writeValue(new TextEncoder().encode('{"CMD":"START"}'));
```

**注意 Web 限制**:
- 必须 HTTPS(或 localhost)
- 必须用户手势触发 requestDevice(自动调起会被拒)
- Chrome / Edge only(Safari 不支持 WebBluetooth)

---

## 11. ESP32 固件侧(给以后想自己写固件的人)

LTS 用的是 ESP-IDF(NimBLE 或 Bluedroid),JSON 命令处理大致是:

```c
// 伪代码(基于 ESP32 端模式)
static void on_write(uint8_t *data, size_t len) {
    cJSON *root = cJSON_ParseWithLength((char*)data, len);
    cJSON *cmd = cJSON_GetObjectItem(root, "CMD");
    cJSON *set = cJSON_GetObjectItem(root, "SET");

    if (cmd) {
        if (strcmp(cmd->valuestring, "START") == 0) motor_start();
        if (strcmp(cmd->valuestring, "STOP")  == 0) motor_stop();
        if (strcmp(cmd->valuestring, "PAUSE") == 0) motor_pause();
        if (strcmp(cmd->valuestring, "OTA")   == 0) ota_start();
        if (strcmp(cmd->valuestring, "WIFI_SCAN") == 0) wifi_scan();
        if (strcmp(cmd->valuestring, "WIFI_CONNECT") == 0) {
            const char *ssid = cJSON_GetObjectItem(set, "WIFI_SSID")->valuestring;
            const char *pass = cJSON_GetObjectItem(set, "WIFI_PASS")->valuestring;
            wifi_connect(ssid, pass);
        }
    } else if (set) {
        apply_settings(set);   // SPD/LED/POW/...
    }

    cJSON_Delete(root);
}

static void send_status() {
    cJSON *root = cJSON_CreateObject();
    cJSON_AddStringToObject(root, "STAT", device_state_char());
    cJSON_AddNumberToObject(root, "PROG", progress);
    cJSON_AddNumberToObject(root, "REM", remaining_sec);
    cJSON_AddNumberToObject(root, "TEMP", chip_temp);
    cJSON_AddBoolToObject(root, "HAS_FIL", has_filament);
    cJSON_AddNumberToObject(root, "SPD", current_speed);
    // ...
    char *json_str = cJSON_PrintUnformatted(root);
    notify((uint8_t*)json_str, strlen(json_str));
    free(json_str);
    cJSON_Delete(root);
}
```

---

## 12. 跨平台客户端 checklist

如果你以后想自己造一个客户端:

- [ ] 用上面的 UUID 做 scan filter(不要只 match name)
- [ ] requestMtu(512) 在服务发现后立即调
- [ ] 写 CCC descriptor `0x2902` 启用 notify
- [ ] 用 kotlinx.serialization,`ignoreUnknownKeys = true`,全字段 nullable
- [ ] 区分 Status / WifiScan / WifiConnectResult / OtaResult / Raw
- [ ] handle `WIFI_CONNECT` 后短期不期待 BLE notify
- [ ] IDLE 状态强制进度条为 0
- [ ] handle partial status updates(merge 或只更新存在字段)
- [ ] 自动重连(2s 延迟)
- [ ] 检查设备是否真的支持 BLE(feature flag)
- [ ] Android 12+ 用 `neverForLocation` flag
- [ ] 真机测试(模拟器不行)

---

## 附录 A:完整命令 → JSON 速查

```jsonc
// 控制
{"CMD":"START"}
{"CMD":"STOP"}
{"CMD":"PAUSE"}
{"CMD":"OTA"}
{"CMD":"WIFI_SCAN"}

// WiFi
{"CMD":"WIFI_CONNECT","SET":{"WIFI_SSID":"home","WIFI_PASS":"secret"}}

// 设置(可单发也可多发)
{"SET":{"SPD":85}}                // 速度 50~100
{"SET":{"LED":50}}                // LED 0~100
{"SET":{"WGT":0}}                 // 转料量 0/1/2/3
{"SET":{"USE_FIL":1}}             // 耗材传感器 bool
{"SET":{"JIN":1}}                 // 完成音效 0~3
{"SET":{"DIR":1}}                 // 方向 bool
{"SET":{"POW":100}}               // 电机力度 80~120
{"SET":{"TRQ":0}}                 // 力矩限制 0~3
{"SET":{"DUR":3600}}              // 参考时长(秒)
{"SET":{"HS":1}}                  // 高速模式 bool
{"SET":{"FAN_SPD":60}}            // 风扇 0~100
{"SET":{"FAN_ALW":0}}             // 风扇常开 bool
```

## 附录 B:完整状态字段速查

```jsonc
{
  "STAT": "R",          // I/R/P/A/U/D
  "HAS_FIL": true,
  "USE_FIL": true,
  "PROG": 42.5,
  "REM": 1800,
  "TEMP": 38,
  "WIFI_SSID": "home",
  "WIFI_OK": true,
  "FW": "1.2.1",
  "OTA_OK": true,

  "SPD": 85, "LED": 50, "DIR": 0, "POW": 100, "TRQ": 0,
  "WGT": 0, "DUR": 3600, "HS": false,
  "FAN_SPD": 60, "FAN_ON": true, "FAN_ALW": false,

  "SSID_LIST": ["..."],         // 仅 WiFi 扫描后
  "WIFI_CONN_RESULT": true      // 仅 WiFi 连接后
}
```

## 附录 C:LTS 客户端生态

| 客户端 | 仓库 | 框架 | License | 状态 |
|---|---|---|---|---|
| Android | `LukasT03/LTS-Control-Android` | Kotlin + Compose | MPL-2.0 | v1.0(2025-10-22 push) |
| iOS | `LukasT03/LTS-Control-iOS` | Swift | TBD | v1.7.1(App Store id 6742149969) |
| Web | `LukasT03/LTS-Control-Web` | WebBluetooth | TBD | host: lukast03.github.io/lts-web-control/ |
| ESP32 固件 | `LukasT03/LTS-Respooler` | C/ESP-IDF(闭源 binary) | MIT | 1.2.1(latest_board_firmware.txt) |
| Web Flasher | `LukasT03/LTS-Web-Flasher` | JS + WebSerial | (未声明) | host: flash.lts-design.com |
| Legacy Downloads | `LukasT03/LTS-Downloads` | mirror | MIT | download.lts-design.com |

ESP32 固件是真正的 source of truth,3 个客户端都是它的薄包装。

---

## 附录 D:硬件 / 板本 / OTA 拓扑

### 板本(V3 vs V4 vs Pro)

| 板本 | MCU | 关键能力 | Flash size |
|---|---|---|---|
| **V3 / "dev"** | ESP32-WROOM-32 | 标准 ESP32,需要外部 USB-Serial 桥(FTDI) | 4 MB |
| **V4 / "v4"** | **ESP32-S3** | Native USB(无需 FTDI),更快烧录 | 4 MB |
| **Respooler Pro** | ESP32-S3 + **9g 舵机** | 精确 filament guide 定位(servo calibration) | - |

**区别**:
- V3 dev 板需要 USB-Serial 桥(像 FTDI),baud 115200
- V4 自研板 ESP32-S3 native USB,baud **921600**(High Speed,见 `flashing-manager.js:481`)
- Pro 在 V4 基础上加舵机,UI 才有 Servo Calibration / Step Distance / Home Position(`servoSettingsGroup` PRO-only overlay)

⚠️ Android 客户端**不区分** V3 vs V4 —— BLE 协议是一样的,只是硬件能力差。

### OTA / Firmware 托管拓扑

```
┌─────────────────────────────────────────────────────────────┐
│  LTS-Respooler 仓库 (main)                                  │
│  github.com/LukasT03/LTS-Respooler                          │
│  ├─ Firmware/                                                │
│  │   ├─ ControlBoard_V3_latest.bin  (4MB, ESP32-WROOM)      │
│  │   ├─ ControlBoard_V4_latest.bin  (4MB, ESP32-S3)         │
│  │   ├─ ControlBoard_V4_OTA.bin     (1.3MB, OTA partition)  │
│  │   ├─ ESP32-WROOM-32_latest.bin   (4MB, V3 OTA)           │
│  │   ├─ ESP32-WROOM-32_OTA.bin      (1.3MB, V3 OTA)         │
│  │   └─ latest_board_firmware.txt   (= "1.2.1")             │
│  └─ README + Firmware changelog                              │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│  LTS 官网 OTA 镜像                                           │
│  respooler.lts-design.com/Firmware/                         │
│  ├─ ESP32-WROOM-32_latest.bin                                │
│  ├─ ControlBoard_V4_latest.bin                               │
│  └─ latest_board_firmware.txt                                │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│  LTS Web Flasher (Chrome WebSerial)                          │
│  flash.lts-design.com                                        │
│  ├─ index.html (UI)                                          │
│  ├─ flashing-manager.js (WebSerial + ESP Web Tools)          │
│  └─ styles.css                                               │
└─────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────┐
│  Legacy mirror (老版本 + 早期 app)                           │
│  download.lts-design.com (CNAME → LTS-Downloads 仓库)        │
└─────────────────────────────────────────────────────────────┘
```

**App 端 OTA 流程**(从 ESP32 角度看):
1. App 发 `{"CMD":"OTA"}`
2. ESP32 切到 OTA 模式,回 `{"OTA_OK":true}` 确认(单独字段,见 `handleIncoming()` 路由)
3. ESP32 自己 fetch `https://respooler.lts-design.com/Firmware/latest_board_firmware.txt` 比较版本号
4. 如果有新版,fetch 对应 .bin 写入 OTA partition
5. App 短期内收不到普通 status notify(ESP32 在写 flash)

**1.2.1 changelog**: "Changed OTA-Update URL" —— 就是从 GitHub raw 切到 `respooler.lts-design.com`。

### 固件 changelog(协议演化路径)

| 版本 | 协议变化 | 对应客户端最低版本 |
|---|---|---|
| 0.9.0 | 初版 BLE 协议 | iOS app 早期 |
| 0.9.1 | 修复 HS 重启丢失 | - |
| 0.9.2 | 改进蓝牙连接稳定性 | - |
| 0.9.3 | 加快速度 + Auto-Stop 警告 | - |
| **1.0.0** | **加 `PAUSE` 命令**(STATUS 多了 `P` 状态) | iOS app 1.0 |
| 1.1.0 | 加 `WGT` 字段(Transfer Amount) | iOS app 1.1 |
| 1.1.1 | 加 Control Board V4 支持 + LED 提亮 | - |
| 1.1.2 | Auto-Stop 长按退出 + 速度重启不衰减 | - |
| **1.2.0** | **加 Servo**(Pro 板支持) + 精确导料控制 | iOS app **1.7.0** |
| **1.2.1** | 改 OTA URL → `respooler.lts-design.com` | iOS app 1.7.1(2 月前 release) |

**关键启示**:
- 协议是**单向兼容**的(老客户端连新固件 OK,字段忽略)
- 但新固件特性(PAUSE / WGT / Servo)需要**新客户端**才能用
- 如果你做自己的客户端,建议**锁到 1.0.0 协议最小子集** 然后按需启用新特性

---

## 附录 E:参考资源(给以后想自己写的人)

```
# 直接读源码(GitHub API,不下载 .bin)
curl https://api.github.com/repos/LukasT03/LTS-Control-Android/contents/app/src/main/java/com/lts/control/core/ble
curl https://raw.githubusercontent.com/LukasT03/LTS-Control-Android/main/app/src/main/java/com/lts/control/core/ble/BleManager.kt

# 抓版本号
curl https://respooler.lts-design.com/Firmware/latest_board_firmware.txt
# → 1.2.1

# 抓 OTA URL
grep -E 'latest.bin|firmware.txt' https://raw.githubusercontent.com/LukasT03/LTS-Web-Flasher/main/flashing-manager.js

# WebBluetooth 真机测试(Chrome/Edge on desktop)
open https://lukast03.github.io/lts-web-control/

# Web 烧录
open https://flash.lts-design.com

# 看看 LTS 作者的 OTA 服务器响应头
curl -I https://respooler.lts-design.com/Firmware/latest_board_firmware.txt
```

---

**文档完。**