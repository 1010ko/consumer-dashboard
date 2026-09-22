<template>
  <div v-if="password" class="mt-2 flex flex-col gap-1.5 transition-all duration-200">
    <div class="flex items-center justify-between text-[11px] leading-4 sm:text-xs">
      <span class="text-n56">{{ $t('login.passwordStrength') }}</span>
      <span :class="strength.textColor" class="font-semibold transition-colors duration-200">
        {{ $t(strength.labelKey) }}
      </span>
    </div>
    <div class="grid grid-cols-4 gap-1.5 h-1">
      <div
        v-for="index in 4"
        :key="index"
        class="h-full rounded-full transition-all duration-300"
        :class="index <= strength.score ? strength.barColor : 'bg-white/10'"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    password?: string
  }>(),
  {
    password: '',
  },
)

const strength = computed(() => {
  const pwd = props.password || ''
  if (!pwd) {
    return {
      score: 0,
      labelKey: '',
      textColor: 'text-n56',
      barColor: 'bg-white/10',
    }
  }

  const len = pwd.length
  const hasLetter = /[a-zA-Z]/.test(pwd)
  const hasLower = /[a-z]/.test(pwd)
  const hasUpper = /[A-Z]/.test(pwd)
  const hasDigit = /\d/.test(pwd)
  const hasSpecial = /[^a-zA-Z0-9]/.test(pwd)

  // 基础要求未满足（长度小于6位，或者缺少字母，或者缺少数字）
  if (len < 6 || !hasLetter || !hasDigit) {
    return {
      score: 1,
      labelKey: 'login.passwordStrengthWeak',
      textColor: 'text-red-hover',
      barColor: 'bg-red-hover',
    }
  }

  // 达到基础要求后计算加分项
  let bonus = 0
  if (len >= 8) bonus++
  if (len >= 12) bonus++
  if (hasLower && hasUpper) bonus++
  if (hasSpecial) bonus++

  if (bonus <= 1) {
    return {
      score: 2,
      labelKey: 'login.passwordStrengthMedium',
      textColor: 'text-yellow',
      barColor: 'bg-yellow',
    }
  } else if (bonus <= 3) {
    return {
      score: 3,
      labelKey: 'login.passwordStrengthStrong',
      textColor: 'text-green',
      barColor: 'bg-green',
    }
  } else {
    return {
      score: 4,
      labelKey: 'login.passwordStrengthVeryStrong',
      textColor: 'text-green',
      barColor: 'bg-green',
    }
  }
})
</script>
