#!/bin/bash
# 消费端自动部署。形态对齐 platform-front/deploy/webhook/deploy.sh，
# 但这仓是**单 app**，不需要「算受影响的 app」那套依赖图判据——改动即重建。
#
# 用法：
#   deploy.sh detect     打印本次是否需要重建（有改动即 yes）
#   deploy.sh run        就地部署当前 HEAD（不拉代码），前台跑完
#   deploy.sh pull-run   拉最新再部署（webhook 用；**立即返回**，构建转后台）
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

# 【本仓要 Node 22，不能用 /usr/local/node（那是 20）】同一台机器上两个前端仓要求不同：
#   platform-front  .node-version = 20.14.0
#   本仓            pnpm 要求 >= 22.13（Dockerfile 原本也是 node:22）
# Node 20 下 pnpm 只 warn 不报错，但装依赖时会炸——是那种「看起来能跑」的坑。
# 所以两个版本并存：/usr/local/node（20，前端四端用）与 /usr/local/node22（本仓用），
# 各自的 deploy.sh 把自己那个放进 PATH 最前面，互不干扰。
# systemd 与交互式 shell 的默认 PATH 都不含它们——脚本自己补，
# 免得「webhook 触发能跑、手动 ssh 进去跑 command not found」。
[ -d /usr/local/node22/bin ] && PATH="/usr/local/node22/bin:$PATH"
export PATH

COMPOSE_FILE=deploy/docker-compose.yml
TAG=deployed
LOG_DIR=deploy/webhook/logs
# 本地实测 nuxt build 峰值 RSS 约 2.8G。测试机内存有限，给 3G 上限靠更早的 GC 换稳定。
NODE_HEAP=${FULOMAX_CONSUMER_NODE_HEAP:-3072}

log() { echo "[$(date '+%F %T')] $*"; }

# 【任何「只为打印」的管道都必须自带兜底 + || true】
# 后端仓踩过：`grep … | head | sed` 在 set -euo pipefail 下没匹配到就返回 1，
# 把整个部署静默杀掉——诊断代码成了终止条件。
dump_tail() {
	local f=$1 n=${2:-15}
	{ tail -n "$n" "$f" 2>/dev/null || echo "(读不到 $f)"; } | sed 's/^/       /' >&2 || true
}

base_ref() { git rev-parse -q --verify "refs/tags/$TAG" 2>/dev/null || true; }

# 需要重建吗：首次部署、或相对上次部署有任何改动。
# 【不做更细的增量】单 app 仓，源码/依赖/配置任何一处变了都要重新 nuxt build，
# 分不出「只改文档」以外的省法；而只改文档的情形由下面的路径判据兜住。
needs_build() {
	local ref=$1
	[ -z "$ref" ] && return 0
	# 仅 README / 文档变动不必重建（构建 30 秒也是 30 秒）。
	#
	# 【别用 `grep -qv <文档模式>` 反向判】它答的是「有没有不匹配的行」，两个错：
	#   ① 空输入（无改动）时 shell 管道里那个空行不匹配文档模式 → 判成「要构建」；
	#   ② 空白行/意外输出都会被算成「有非文档改动」。
	# 改成正向：把文档路径**滤掉**，看还剩不剩东西。剩了才建。
	local rest
	rest=$(git diff --name-only "$ref" HEAD | grep -vE '^(README\.md|docs/)' || true)
	[ -n "$rest" ]
}

deps_changed() {
	local ref=$1
	[ -z "$ref" ] && return 0
	! git diff --quiet "$ref" HEAD -- pnpm-lock.yaml package.json 2>/dev/null
}

# 【ensure_deps 必须排在 build 之前】nuxt build 要 node_modules；全新 clone 上它一定不存在，
# 而首次部署恰恰是唯一一次它不存在的场景。platform-front 那边实撞过：
# 顺序反了 → 首次 webhook 触发即死，且报错被吞、日志只有一行。
ensure_deps() {
	local ref=$1
	if [ ! -d node_modules ]; then
		log "node_modules 不存在（首次部署），pnpm install…"
	elif deps_changed "$ref"; then
		log "依赖清单有变，pnpm install…"
	else
		log "依赖清单未变且 node_modules 在位，跳过 pnpm install"
		return 0
	fi
	mkdir -p "$LOG_DIR"
	# 【CI=true 不能少】pnpm 在需要**删除/重建 node_modules** 时（换了 pnpm 版本、
	# lockfile 变了、store 不匹配）会要交互确认，非 TTY 环境下直接中止：
	#   ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY
	#   Aborted removal of modules directory due to no TTY
	# 自动部署天然没有 TTY，撞上就是必挂。CI=true 让 pnpm 按非交互语义直接重建。
	if ! CI=true pnpm install --frozen-lockfile >"$LOG_DIR/install.log" 2>&1; then
		log "❌ pnpm install 失败，中止（不前移 tag，下次重试）"
		dump_tail "$LOG_DIR/install.log" 20
		return 1
	fi
}

detect() {
	local ref
	ref=$(base_ref)
	if needs_build "$ref"; then echo yes; else echo no; fi
}

run_fg() {
	exec 9>"$(git rev-parse --absolute-git-dir)/consumerdeploy.lock"
	flock 9

	mkdir -p "$LOG_DIR"
	local ref
	ref=$(base_ref)
	log "基准 ref: ${ref:-（无 deployed 标记，按首次全量）}  HEAD: $(git rev-parse --short HEAD)"

	if ! needs_build "$ref"; then
		# 与后端/前端同样的取舍：不前移 tag 的话下次增量基准偏旧，判定语义就错了
		git tag -f "$TAG" HEAD >/dev/null
		log "仅文档变动，跳过构建（deployed → $(git rev-parse --short HEAD)）"
		return 0
	fi

	ensure_deps "$ref"

	log "构建：nuxt build（堆上限 ${NODE_HEAP}m）"
	if ! NODE_OPTIONS="--max-old-space-size=$NODE_HEAP" pnpm build >"$LOG_DIR/build.log" 2>&1; then
		log "❌ 构建失败，中止（不前移 tag）"
		dump_tail "$LOG_DIR/build.log" 25
		return 1
	fi
	log "构建完成"

	# 产物非空核查：构建工具有缓存时，「构建成功」与「产物是旧的」长得一模一样。
	# platform-front 那边实撞过（四端构建其实全红、dist 停在三周前没人发现）。
	if [ ! -s ".output/server/index.mjs" ]; then
		log "❌ .output/server/index.mjs 不存在或为空，中止（不前移 tag）"
		return 1
	fi

	log "重建容器"
	: >"$LOG_DIR/docker.log" # 本轮清空：下面是追加写，不清的话 dump_tail 会把上次的报错当本次的
	if ! docker compose -f "$COMPOSE_FILE" build consumer >>"$LOG_DIR/docker.log" 2>&1; then
		log "❌ 镜像构建失败，中止（不前移 tag）"
		dump_tail "$LOG_DIR/docker.log" 20
		return 1
	fi
	if ! docker compose -f "$COMPOSE_FILE" up -d consumer >>"$LOG_DIR/docker.log" 2>&1; then
		log "❌ 容器启动失败，中止（不前移 tag）"
		dump_tail "$LOG_DIR/docker.log" 20
		return 1
	fi

	git tag -f "$TAG" HEAD >/dev/null # 全部成功才记账；中途失败保持原位，下次重算
	log "✅ 部署完成 $(git rev-parse --short HEAD)"
}

pull_run() {
	git pull --ff-only

	# 【必须转后台】nuxt build 按分钟计，同步跑会撞 codeup 的 webhook 超时，
	# 平台侧看到失败会重试甚至禁用 webhook（后端仓因此瘫过一个半月）。
	# setsid：nohup 挡不住进程组被整体清理（实撞过，日志停在半截）。
	mkdir -p "$LOG_DIR"
	local ts
	ts=$(date '+%Y%m%d-%H%M%S')
	setsid "$0" run-fg >"$LOG_DIR/deploy-$ts.log" 2>&1 </dev/null &
	ls -1t "$LOG_DIR"/deploy-*.log 2>/dev/null | tail -n +21 | xargs -r rm -f || true
	echo "已受理：拉到 $(git rev-parse --short HEAD)，构建转后台，日志 $LOG_DIR/deploy-$ts.log"
}

case "${1:-}" in
detect) detect ;;
run | run-fg) run_fg ;;
pull-run) pull_run ;;
*)
	echo "用法: $0 {detect|run|pull-run}" >&2
	exit 2
	;;
esac
