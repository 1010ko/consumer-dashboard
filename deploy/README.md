# 消费端自动部署

形态与 backend / platform-front 两仓一致：**codeup webhook → 拉代码 → 构建 → 重建容器 → 前移 `deployed` 标记**。

```
push master
   └─> codeup webhook ──> :19002 /hooks/deploy-codeup
                             └─> deploy.sh pull-run
                                   ├─ git pull --ff-only
                                   └─ setsid deploy.sh run  (后台，立即应答)
                                        ├─ 判断是否需要重建（仅文档变动则跳过）
                                        ├─ pnpm install（仅当依赖清单变了 / node_modules 不在）
                                        ├─ nuxt build（宿主机）
                                        ├─ 产物非空核查（.output/server/index.mjs）
                                        ├─ docker compose build + up -d
                                        └─ git tag -f deployed HEAD
```

## 与另外四个端（platform-front）的区别

| | platform-front 四端 | 本仓 |
|---|---|---|
| 形态 | Vben SPA，静态文件 | **Nuxt 4 SSR**，真 Node 服务（Nitro） |
| 容器 | nginx 发文件 | `node .output/server/index.mjs` 常驻 |
| API 同源 | 容器内 nginx 反代 `/v1` → BFF | **没有反代层**，由网关在同主机名上按路径转发 |
| 增量判据 | turbo 依赖图算受影响 app | 单 app，有非文档改动即重建 |

## 地址与端口

- 门户：`http://consumer.43.156.29.163.nip.io/`
- 容器直连备用：`5005`（前四端是 5001-5004）
- webhook 接收器：`19002`（后端 19000、platform-front 19001）

## 首次装机

前提：后端栈已在跑（容器要加入 `giftumo_default` 网络）。

```bash
# 1. node 22 + pnpm。
#
# ⚠️ 【必须是 22，且要与 platform-front 的 20 并存】本仓 pnpm 要求 >= 22.13
#    （原 Dockerfile 也是 node:22），而同机的 platform-front 固定 20.14.0。
#    Node 20 下 pnpm 只 warn 不报错，装依赖时才炸——「看起来能跑」的坑。
#    所以装到 /usr/local/node22，与 /usr/local/node（20）并存，各自 deploy.sh 各取所需。
#
# ⚠️ 【必须先升 corepack】Node 自带的旧版内置 npm registry 签名公钥已过期，
#    装 pnpm 会报 `Cannot find matching keyid`，报错内容完全不提「密钥过期」。
curl -fsSL https://nodejs.org/dist/v22.13.0/node-v22.13.0-linux-x64.tar.xz | tar -xJ -C /usr/local
mv /usr/local/node-v22.13.0-linux-x64 /usr/local/node22
export PATH=/usr/local/node22/bin:$PATH
npm install -g corepack@latest && corepack enable

# 2. 克隆
git clone git@codeup.aliyun.com:.../consumer-dashboard.git /srv/consumer-dashboard

# 3. webhook 接收器
cp deploy/webhook/giftumo-consumer-webhook.service /etc/systemd/system/
echo "DEPLOY_WEBHOOK_SECRET=<与 codeup 里填的一致>" > /etc/default/giftumo-consumer-webhook
chmod 600 /etc/default/giftumo-consumer-webhook
systemctl daemon-reload && systemctl enable --now giftumo-consumer-webhook
```

**第 4 步：codeup 配 webhook（URL `http://<IP>:19002/hooks/deploy-codeup`，事件 Push），
然后推一次 master 触发首次构建——别手动跑 `deploy.sh run` 把它做掉。**
没有 `deployed` 标记时脚本本来就按全量处理，所以首次正好是验证整条链的最佳时机：
手动跑只验后半段，**投递那半段没验**——后端仓的教训正是这个（webhook 次次返回成功、
`deployed` 两周没动，没人发现，因为没人从推送这一端验过）。

## 几处刻意的设计

**API 地址留空 = 同源相对路径。** 浏览器发 `/v1/consumer/xxx`，由 traefik 在
`consumer.<IP>.nip.io` 上按 `PathPrefix(/v1/consumer)` 转给 consumer-bff。
仓里 `.env` 的 `http://172.16.3.16:8005` 是**开发机局域网地址**，只在本地 dev 有效。

**Nuxt 的 runtimeConfig 是运行时读 env 的**（不像 vite 把值烘进产物），
所以改 API 地址不用重新构建，重启容器即可。

**网关那两条 rule 的优先级是有意的**：traefik 按 rule 长度排序，
`Host(...) && PathPrefix(/v1/consumer)`（优先级 67）压过 `Host(...)`（37）。
少了前一条，API 请求会被 Host 规则吃掉打到 Nuxt 上变 404。

**失败一律不前移 `deployed`。** 判断部署成没成看 `deployed` 有没有动，
**别看 webhook 的 HTTP 应答**——它只说「已受理」。
