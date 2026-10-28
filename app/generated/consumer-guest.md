# Capability: consumer-guest（消费端游客交易）

## 身份与归属

游客不写入 IAM 用户表。`POST /v1/consumer/auth/guest` 在解析并校验当前商城后，签发有效期 30 天的游客 JWT，返回 `token` 与 `expiresAt`（UTC RFC3339）。游客 ID 由后端生成 256 位随机值；凭证含独立 audience、issuer、商城与商户，不接受客户端指定游客 ID。

后续请求使用 `Authorization: Bearer <token>`。前端需要保留凭证以跨页面访问订单；仅有订单号、联系邮箱或 IP 不构成访问权限。无效、过期、跨商城或跨商户的凭证返回 `401 UNAUTHORIZED`。

游客订单固定为 `buyer_type=guest`、`buyer_id=0`，在订单头 metadata 保存 `guest_session_id` 与 `contact_email`，通知邮箱单独保存到 `notify_email`。游客事后注册不认领历史订单，会员 Token 不能访问游客订单。

## 接口范围

以下接口同时接受会员 Token 和游客 Token，权限由 proto 的 `authenticated=true` 与 `allow_guest=true` 派生；单独声明 `allow_guest` 不放行。首页、商品、下单要素、国家和支付方式继续允许匿名访问。

| 接口 | 游客行为 |
|---|---|
| `POST /v1/consumer/stores/{slug}/checkout/preview` | 按商城零售价计算，无会员折扣；不能传 `userCouponId` |
| `POST /v1/consumer/stores/{slug}/orders` | 必须填写有效 `notifyEmail` 和 `clientToken`；游客身份只取已验证的 Token |
| `POST /v1/consumer/orders/{order_no}/payments` | 仅本人订单；拒绝余额等需要付款人账户认证的支付方式 |
| `GET /v1/consumer/payments/{payment_no}` | 通过支付单关联订单核对游客归属 |
| `POST /v1/consumer/orders/{order_no}/payments/switch` | 仅本人待支付订单 |
| `POST /v1/consumer/orders/{order_no}/payments/cancel` | 仅本人待支付订单 |
| `GET /v1/consumer/orders/{order_id}` | 仅本人订单；不查询会员售后记录，不返回会员售后操作 |
| `POST /v1/consumer/orders/{order_id}/cancel` | 仅本人待支付订单 |
| `POST /v1/consumer/orders/{order_id}/confirm` | 归属校验后复用现有订单确认规则 |
| `GET /v1/consumer/orders/{order_id}/card-secret` | 仅本人订单，卡密默认脱敏 |
| `POST /v1/consumer/orders/{order_id}/card-secret/reveal` | 以游客凭证和订单归属授权明文查看；会员仍须登录密码二次验证 |

订单访问必须同时匹配游客身份、商城、商户和游客买家类型；不匹配统一返回 `404 ORDER_NOT_FOUND`。会员订单列表、个人资料、钱包、优惠券、收藏、权益、售后仍要求会员登录。

## 幂等与领域约束

所有游客的 `buyer_id` 都为 0，因此 trade 对 `(guest_session_id, client_token)` 做 SHA-256 派生后，复用现有订单号占位和订单唯一约束。同一游客重试返回同一单；不同游客即便发送相同 `clientToken` 也不会串单。

trade 同时拒绝游客买家 ID、缺失或非法游客身份/邮箱、会员券和会员折扣。游客字段使用现有订单 metadata，不新增用户或订单表字段。

## 验证

- `consumer-bff/internal/service/guest_test.go`：真实 HTTP 路由、权限扫描、游客下单到支付/查单/查看卡密；跨游客、跨商城、跨商户及会员边界。
- `consumer-bff/internal/middleware/guest_test.go`：签名、用途、算法、有效期与身份字段验证。
- `trade/internal/biz/guest_order_test.go`：游客身份/邮箱持久化、幂等隔离与会员权益拒绝。
- `trade/internal/service/guest_order_test.go`：游客身份经 gRPC 入参保存并从订单详情读回。
- 越权与幂等隔离用例已通过临时移除归属检查、移除游客幂等隔离分别验证断言会失败，验证后恢复实现。
