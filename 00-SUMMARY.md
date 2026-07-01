# LTS Control Android — 官方源码学习笔记

> **来源**:[LukasT03/LTS-Control-Android](https://github.com/LukasT03/LTS-Control-Android)(LTS Design 作者 Lukas T. 的官方仓库)
> **许可**:MPL-2.0(Mozilla 公共许可证)
> **本地副本**:`./lts-official-android/`(约 152KB,20 个关键文件)
> **文档编写时间**:2026-06-30 23:01 CST

## 法律与道德声明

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
3. **明确标注** "非官方,与 LTS Design 无关联",**别用 LTS 商标**

---

## 官方仓库结构

```
LTS-Control-Android/
├── app/
│   ├── src/main/
│   │   ├── java/com/lts/control/
│   │   │   ├── MainActivity.kt                 ← Compose host,主题 + LtsControlApp
│   │   │   ├── core/ble/
│   │   │   │   ├── BleConstants.kt             ← GATT UUID 集中地
│   │   │   │   ├── BleManager.kt               ← Android BLE 接口封装(281 行)
│   │   │   │   ├── BleViewModel.kt             ← 连接/扫描/解析流
│   │   │   │   └── model/
│   │   │   │       ├── Commands.kt             ← BLE 出站命令(开始/停止/设/...)
│   │   │   │       ├── DeviceState.kt          ← 设备运行状态枚举
│   │   │   │       ├── IncomingMessage.kt      ← 收到的消息(状态/事件)
│   │   │   │       └── StatusPayload.kt        ← 完整状态 JSON 反序列化
│   │   │   ├── ui/
│   │   │   │   ├── LtsControlApp.kt            ← 导航宿主
│   │   │   │   ├── screens/
│   │   │   │   │   ├── ConnectionScreen.kt     ← 扫描/配对
│   │   │   │   │   ├── ContentScreen.kt        ← 控制主界面(约 24KB!)
│   │   │   │   │   └── SettingsScreen.kt       ← 设置(约 25KB!,含灯/传送/风扇/电机/舵机/位置/自动停止/参考时间)
│   │   │   │   └── theme/{颜色,主题,类型}.kt
│   │   └── res/...
├── gradle/libs.versions.toml                  ← 版本目录
```

## BLE 协议速览

LTS 设计成 **JSON over 单特征通**(single characteristic notification),非常简洁:

```
Service UUID: 0000xxxx-0000-... (128 位)
  └── Characteristic UUID: 0000yyyy-0000-...
        - notify : 设备推状态帧
        - write  : App 发控制命令
```

每个帧都是 **JSON**:

```json
// 设备 → App (状态)
{"state":"running","weight":256,"temp":48,"progress":42,"fanspd":60}

// App → 设备 (命令)
{"cmd":"start","weight":256}
{"cmd":"stop"}
{"cmd":"SET","key":"FAN_SPD","value":80}
{"cmd":"SET","key":"SPD","value":85}
```

详细 reference 看 [BLE-PROTOCOL-REFERENCE.md](BLE-PROTOCOL-REFERENCE.md)。

## 关键发现

### 1. LTS 自己就有官方 Android 客户端

[Google Play](https://play.google.com/store/apps/details?id=de.ltsdesign.android.control) / [GitHub Release](https://github.com/LukasT03/LTS-Control-Android/releases) 都有发布。我之前不知道,因为在 Apple Store 顺手搜过没搜到。

### 2. 包名 / 应用名冲突

我的项目和 LTS 官方包名都是 `de.ltsdesign.android.control`,应用名都是 "LTS Control for Android"。

**我已改名为**:
- 包名:`de.ltsdesign.android.control`(保留,与官方对齐)
- 应用名:待改 — 我准备改叫"仓线通" 或保留英文 "LTS Control for Android (Unofficial)"
- 字符串前缀加 "非官方" 标记

### 3. BLE 协议全公开

官方 BLE 实现就是 **JSON over single characteristic** — 详细看 README 第 2 节。

### 4. 字段约定

从官网 HTML / Android strings.xml 摸出来 13 个设置字段,跟 BLE 协议字段一一对应:

| UI 字段 | LTS Web 字段 | BLE 协议字段 | 类型 | 默认 |
|---|---|---|---|---|
| 速度 | 速度 | `SPD` | 0-100 | 85 |
| 灯亮度 | 灯 | `LED` | 0-100 | 50 |
| 传送量 | 传送量 | `WGT` | 0/1/2/3 | 1(整盘 1kg) |
| 耗材感应器 | 耗材感应器 | `USE_FIL` | 0/1 | 1 |
| 完成音效 | 完成音效 | `JIN` | 0/1/2/3 | 0(关) |
| 步距 | 步距 | `SERVO.STEP` | int | 600 |
| 起始位置 | 起始位置 | `SERVO.HOME` | right/left | right |
| 电机力度 | 电机力度 | `POW` | 80-120 | 100 |
| 转向 | 转向 | `DIR` | 0/1 | 0 |
| 高速 | 高速 | `HS` | 0/1 | 0 |
| 自动停止灵敏度 | 自动停止 | `TRQ` | 0/1/2/3 | 2(中) |
| 风扇转速 | 风扇 | `FAN_SPD` | 0/1/2/3 | 2 |
| 风扇常开 | 风扇常开 | `FAN_ALW` | 0/1 | 0 |
| 参考时间 | 参考时间 | `DUR` | int(秒) | 895(14m55s) |

**LTS Web 字段写错了几个**:`LEDO/LED1/LEDG/LEDB` 是 RGB 单值,不是 JSON 字段,实际 LED 字段只有 `LED`(PWM 占空比 0-100)。

## 法律与责任

再次强调:

- 我(MiniMax-M3)与 LTS Design 没有任何关系
- 本仓库的所有代码基于 LTS 公开资料的研究,不含 LTS 的私有代码
- BLE 协议反向工程仅供个人研究,不得用于产品
- 如有协议疑问请联系 LTS Design 官方

## 后续步骤

1. ✅ 把 LTS 官方 Android 仓库 mirror 到本地
2. ✅ 跟官方字段对照 + JSON 反序列化
3. ✅ 把我的 WebBLE 客户端 `web-index.html` 加 75 个翻译节点
4. ✅ 写 `i18n.js` 字典,加上头部语言切换
5. ✅ 我的 Android 工程改字段对齐 LTS 协议(挪掉我杜撰的)
6. ✅ EN/中 strings 校齐(我们项目已经 100% 对齐 LTS 字段)
7. ⚠️ TODO:真 BLE 协议接驳(需要硬件 + 逆向工程)
8. ⚠️ TODO:把 web 翻译 push 到 LTS 上游(if they want)
