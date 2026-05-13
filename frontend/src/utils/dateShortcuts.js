/**
 * 日期选择器快捷选项配置
 * 共用于 OrderList.vue 和 ProductList.vue 等页面
 */
export const dateShortcuts = [
  {
    text: '昨天',
    value: () => {
      const yesterday = new Date()
      yesterday.setDate(yesterday.getDate() - 1)
      return [yesterday, yesterday]
    },
  },
  {
    text: '今天',
    value: () => {
      const today = new Date()
      return [today, today]
    },
  },
  {
    text: '最近三天',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setDate(start.getDate() - 2)
      return [start, end]
    },
  },
  {
    text: '最近七天',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setDate(start.getDate() - 6)
      return [start, end]
    },
  },
  {
    text: '最近十天',
    value: () => {
      const end = new Date()
      const start = new Date()
      start.setDate(start.getDate() - 9)
      return [start, end]
    },
  },
  {
    text: '本周',
    value: () => {
      const today = new Date()
      const dayOfWeek = today.getDay() || 7
      const start = new Date(today)
      start.setDate(today.getDate() - dayOfWeek + 1)
      return [start, today]
    },
  },
  {
    text: '上周',
    value: () => {
      const today = new Date()
      const dayOfWeek = today.getDay() || 7
      const start = new Date(today)
      start.setDate(today.getDate() - dayOfWeek - 6)
      const end = new Date(today)
      end.setDate(today.getDate() - dayOfWeek)
      return [start, end]
    },
  },
  {
    text: '本月',
    value: () => {
      const today = new Date()
      const start = new Date(today.getFullYear(), today.getMonth(), 1)
      return [start, today]
    },
  },
  {
    text: '上月',
    value: () => {
      const today = new Date()
      const start = new Date(today.getFullYear(), today.getMonth() - 1, 1)
      const end = new Date(today.getFullYear(), today.getMonth(), 0)
      return [start, end]
    },
  },
  {
    text: '上上月',
    value: () => {
      const today = new Date()
      const start = new Date(today.getFullYear(), today.getMonth() - 2, 1)
      const end = new Date(today.getFullYear(), today.getMonth() - 1, 0)
      return [start, end]
    },
  },
]
