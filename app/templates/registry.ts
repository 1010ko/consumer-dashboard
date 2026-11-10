import { defineAsyncComponent, type Component } from 'vue'

/**
 * 商城模板注册表，按目录约定发现视图：templates/<模板 id>/views/<视图名>View.vue。
 * 每个视图按需加载（各模板单独拆包）。
 *
 * 页面只负责取数（composables/use*Page），视图只负责展示，入参统一是 `vm`。
 * 模板可以只覆盖部分视图，没覆盖的回落到 default。
 */
// 商城模板按需加载注册表（支持 default 与各定制模板，包含 Blindbox, Wheel, Egg, Grid 等）
const loaders = import.meta.glob<Component>('./*/views/*View.vue', { import: 'default' })

const DEFAULT_TEMPLATE = 'default'
const resolved = new Map<string, Component>()

const loaderOf = (templateId: string, name: string) => loaders[`./${templateId}/views/${name}View.vue`]

export function resolveTemplateView(templateId: string, name: string): Component {
  const id = loaderOf(templateId, name) ? templateId : DEFAULT_TEMPLATE
  const key = `${id}:${name}`
  let view = resolved.get(key)
  if (!view) {
    const loader = loaderOf(id, name)
    if (!loader) throw new Error(`Template view "${name}" is missing from the default template`)
    view = defineAsyncComponent(loader)
    resolved.set(key, view)
  }
  return view
}
