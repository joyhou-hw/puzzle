# ADR-002: 重力控制实现

## 状态
已接受

## 背景
需要在移动端实现"水平端着手机，角色向倾斜方向移动"的重力控制。

## 决策
使用 **DeviceOrientationEvent** 的 `beta`/`gamma` 角度计算倾斜，配合死区、低通滤波、零点校准、最大倾角限幅。

## 理由
1. `beta`（前后倾斜 -180~180）和 `gamma`（左右倾斜 -90~90）足以计算水平端持时的倾斜方向
2. `DeviceOrientationEvent` 兼容 iOS Safari 13+ 和 Android Chrome
3. iOS 13+ 需要用户手势触发 `requestPermission()`，符合需求

## 实现要点
1. 检测安全上下文 `window.isSecureContext`
2. 用户点击"启用重力控制"后调用 `requestPermission()`
3. 校准时采集当前 beta/gamma 作为零点
4. 每帧：原始值 → 减去零点 → 死区过滤 → 低通滤波 → 灵敏度映射 → 限幅
5. 处理屏幕旋转（横屏/竖屏映射不同）
6. 非安全上下文或权限拒绝时降级为触控双摇杆

## 影响
- 必须部署在 HTTPS 或 localhost
- iOS 用户需额外点击授权
- 需要校准 UI
