import assert from 'node:assert/strict'
import test from 'node:test'
import { computed, ref } from 'vue'

import type { InboxItem } from '../app/generated/notification/v1/inbox.pb.ts'

test('notification i18n fallback: prefers current lang, falls back to en-US, then title', () => {
  const itemWithAllLangs: InboxItem = {
    id: 'n1',
    title: '默认标题',
    content: '默认内容',
    i18n: {
      'zh-CN': { title: '中文标题', content: '中文内容' },
      'en-US': { title: 'English Title', content: 'English Content' },
    },
    eventCode: 'order.paid',
    category: 'order',
    relatedId: 'MO123',
    relatedParentId: '',
    isRead: false,
    sendTime: '1731144720000',
    urgent: false,
    isAnnouncement: false,
    expiresAt: '0',
  }

  function getItemTitle(item: InboxItem, lang: string): string {
    if (item.i18n) {
      if (item.i18n[lang]?.title) return item.i18n[lang].title
      const key = Object.keys(item.i18n).find(k => k.toLowerCase() === lang.toLowerCase())
      if (key && item.i18n[key]?.title) return item.i18n[key].title
      if (item.i18n['en-US']?.title) return item.i18n['en-US'].title
      if (item.i18n['en']?.title) return item.i18n['en'].title
    }
    return item.title || ''
  }

  // Exact zh-CN match
  assert.equal(getItemTitle(itemWithAllLangs, 'zh-CN'), '中文标题')
  // Exact en-US match
  assert.equal(getItemTitle(itemWithAllLangs, 'en-US'), 'English Title')
  // Fallback to en-US when language not present
  assert.equal(getItemTitle(itemWithAllLangs, 'fr-FR'), 'English Title')

  // Legacy item without i18n
  const legacyItem: InboxItem = {
    id: 'n2',
    title: '旧消息无多语言',
    content: '旧内容',
    i18n: {},
    eventCode: 'order.paid',
    category: 'order',
    relatedId: '',
    relatedParentId: '',
    isRead: true,
    sendTime: '1731144720000',
    urgent: false,
    isAnnouncement: false,
    expiresAt: '0',
  }
  assert.equal(getItemTitle(legacyItem, 'zh-CN'), '旧消息无多语言')
  assert.equal(getItemTitle(legacyItem, 'en-US'), '旧消息无多语言')
})

test('announcement rules: cannot be deleted or marked unread', () => {
  const normalItem: InboxItem = {
    id: 'n1',
    title: '普通订单通知',
    content: '您的订单已完成',
    i18n: {},
    eventCode: 'order.fulfilled',
    category: 'order',
    relatedId: 'MO001',
    relatedParentId: '',
    isRead: true,
    sendTime: '1731144720000',
    urgent: false,
    isAnnouncement: false,
    expiresAt: '0',
  }

  const announcementItem: InboxItem = {
    id: 'n2',
    title: '系统维护公告',
    content: '今晚进行系统维护升级',
    i18n: {},
    eventCode: 'system.announcement',
    category: 'system',
    relatedId: '',
    relatedParentId: '',
    isRead: false,
    sendTime: '1731144720000',
    urgent: false,
    isAnnouncement: true,
    expiresAt: '0',
  }

  function canMarkUnread(item: InboxItem): boolean {
    return !item.isAnnouncement && item.isRead
  }

  function canDelete(item: InboxItem): boolean {
    return !item.isAnnouncement
  }

  assert.equal(canMarkUnread(normalItem), true)
  assert.equal(canDelete(normalItem), true)

  assert.equal(canMarkUnread(announcementItem), false)
  assert.equal(canDelete(announcementItem), false)
})

test('notification stats: correctly computes unread, read, today, and total counts', () => {
  const now = new Date()
  const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const yesterdayMs = todayMs - 86400000

  const notifications = ref<InboxItem[]>([
    {
      id: '1',
      title: '今日未读1',
      content: '',
      i18n: {},
      eventCode: 'order.paid',
      category: 'order',
      relatedId: '1',
      relatedParentId: '',
      isRead: false,
      sendTime: String(todayMs + 1000),
      urgent: false,
      isAnnouncement: false,
      expiresAt: '0',
    },
    {
      id: '2',
      title: '今日已读2',
      content: '',
      i18n: {},
      eventCode: 'order.fulfilled',
      category: 'order',
      relatedId: '2',
      relatedParentId: '',
      isRead: true,
      sendTime: String(todayMs + 2000),
      urgent: false,
      isAnnouncement: false,
      expiresAt: '0',
    },
    {
      id: '3',
      title: '昨日未读3',
      content: '',
      i18n: {},
      eventCode: 'fund.bill',
      category: 'fund',
      relatedId: '3',
      relatedParentId: '',
      isRead: false,
      sendTime: String(yesterdayMs),
      urgent: true,
      isAnnouncement: false,
      expiresAt: '0',
    },
  ])

  const unreadCount = computed(() => notifications.value.filter(n => !n.isRead).length)
  const totalCount = computed(() => notifications.value.length)
  const readCount = computed(() => totalCount.value - unreadCount.value)
  const todayCount = computed(() => notifications.value.filter(n => Number(n.sendTime) >= todayMs).length)

  assert.equal(unreadCount.value, 2)
  assert.equal(totalCount.value, 3)
  assert.equal(readCount.value, 1)
  assert.equal(todayCount.value, 2)
})

test('event code routing: maps to correct destination page', () => {
  function getRouteForNotification(item: { eventCode: string; category: string; relatedId?: string }): string {
    const relatedId = item.relatedId?.trim()
    const code = item.eventCode || ''
    const cat = item.category || ''

    if (code.startsWith('order.') || cat === 'order') {
      return relatedId ? `/order-detail/${relatedId}` : '/orders'
    }
    if (code.startsWith('aftersale.') || cat === 'aftersale') {
      return relatedId ? `/after-sale/${relatedId}` : '/after-sale'
    }
    if (code.startsWith('settlement.') || code.startsWith('withdraw.') || code.startsWith('balance.') || code.startsWith('recharge.') || cat === 'fund') {
      return '/balance'
    }
    if (code.startsWith('coupon.')) {
      return '/coupons'
    }
    if (code.startsWith('member.')) {
      return '/member'
    }
    if (code.startsWith('agent.')) {
      return '/promote'
    }
    if (code.startsWith('distribution.')) {
      return '/distribution'
    }
    return '/notifications'
  }

  assert.equal(getRouteForNotification({ eventCode: 'order.paid', category: 'order', relatedId: 'MO123' }), '/order-detail/MO123')
  assert.equal(getRouteForNotification({ eventCode: 'order.paid', category: 'order' }), '/orders')
  assert.equal(getRouteForNotification({ eventCode: 'aftersale.approved', category: 'aftersale', relatedId: 'AF456' }), '/after-sale/AF456')
  assert.equal(getRouteForNotification({ eventCode: 'recharge.credited', category: 'fund' }), '/balance')
  assert.equal(getRouteForNotification({ eventCode: 'coupon.granted', category: 'system' }), '/coupons')
  assert.equal(getRouteForNotification({ eventCode: 'member.level_changed', category: 'system' }), '/member')
})

