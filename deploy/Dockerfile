# 消费端（Nuxt 4 SSR / Nitro）运行镜像。
#
# 【只装产物，不在容器里构建】与仓里原来那份多阶段 Dockerfile 相反，理由与
# platform-front 那四个端一致：容器内构建每次都要重新 pnpm install + nuxt build，
# 而测试机是 2 核 / 可用内存有限（本地实测 nuxt build 峰值 RSS 2.8G）——
# 那样跑一次又慢又可能 OOM，且拿不到宿主机的依赖与构建缓存。
# 构建放宿主机（deploy/webhook/deploy.sh），容器只把 .output 装进来，秒级完成。
#
# 【与另外四个端的区别】那四个是静态站，用 nginx 发文件；
# 这个是 ssr: true 的真 Node 服务，必须常驻进程跑 Nitro server。
FROM node:22-alpine

WORKDIR /app
ENV NODE_ENV=production
# Nitro 监听 80：与前四端容器对齐，traefik 一律按容器名 :80 连
ENV HOST=0.0.0.0 PORT=80 NITRO_HOST=0.0.0.0 NITRO_PORT=80

# .output 自带所有运行期依赖（Nitro 已把 node_modules 打进去），不需要再 pnpm install
COPY .output ./.output

EXPOSE 80
# 健康检查查的是真页面而不是固定 200：证明 Nitro 起来了且能渲染，
# 而不只是端口开着。wget 是 alpine 自带的 busybox 版。
# 【用 127.0.0.1 不用 localhost】容器内 localhost 可能先解析到 ::1，
# 那样健康检查恒失败而服务其实好好的（前四端实撞过一次）。
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO /dev/null http://127.0.0.1/ || exit 1

CMD ["node", ".output/server/index.mjs"]
