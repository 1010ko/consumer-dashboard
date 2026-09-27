<template>
  <div class="menu-group" :class="{ 'menu-group--open': open && !compact }" :style="{ '--g': groupIndex }">
    <!-- Header: link + fold arrow (arrow is not a descendant of the link) -->
    <div
      class="menu-item menu-reveal"
      :class="{ 'menu-item--active': headActive }"
      @mouseenter="onEnter"
    >
      <NuxtLink :to="to" class="menu-item__link" :aria-label="compact ? label : undefined">
        <span class="menu-item__icon">
          <UIcon :name="icon" class="size-5" />
        </span>
        <span class="menu-item__label">{{ label }}</span>
      </NuxtLink>
      <button
        type="button"
        class="menu-item__arrow"
        :aria-expanded="open"
        :aria-label="open ? $t('nav.collapse') : $t('nav.expand')"
        @click.stop="toggle"
      >
        <UIcon name="i-lucide-chevron-down" class="size-4" />
      </button>
      <span class="menu-item__shine" aria-hidden="true" />
      <span v-if="compact" class="menu-item__tip" :style="{ '--tip-top': tipTop }" role="tooltip">{{ label }}</span>
    </div>

    <!-- Children fold with a grid-rows transition; compact mode always shows them (icons only) -->
    <div class="menu-fold" :class="{ 'menu-fold--open': open || compact }">
      <div>
        <div class="menu-fold__body">
          <slot />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { stripStorePrefix } from '~/utils/store-context'

const props = withDefaults(defineProps<{
  /** Persist key for the fold state */
  id: string
  to: string
  icon: string
  label: string
  compact?: boolean
  /** Header counts as active only on an exact path match */
  exact?: boolean
  /** Stagger offset for the reveal animation */
  groupIndex?: number
  defaultOpen?: boolean
}>(), { groupIndex: 0, defaultOpen: true })

const route = useRoute()

const cookie = useCookie<boolean | null>(`sidebar_fold_${props.id}`, { maxAge: 60 * 60 * 24 * 365, path: '/' })
const open = useState<boolean>(`sidebar-fold-${props.id}`, () => cookie.value ?? props.defaultOpen)

function toggle() {
  open.value = !open.value
  cookie.value = open.value
}

const headActive = computed(() => {
  const path = stripStorePrefix(props.to).split('?')[0]!
  const currentPath = stripStorePrefix(route.path)
  if (props.exact) {
    if (path === '/products' && currentPath.startsWith('/product-detail')) return true
    return currentPath === path && !route.query.category
  }
  return currentPath === path || currentPath.startsWith(path + '/')
})

const tipTop = ref('0px')
function onEnter(e: MouseEvent) {
  if (!props.compact) return
  const r = (e.currentTarget as HTMLElement).getBoundingClientRect()
  tipTop.value = `${Math.min(r.top + r.height / 2, window.innerHeight - 40)}px`
}
</script>
