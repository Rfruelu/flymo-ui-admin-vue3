export const MATERIAL_TYPE_IMAGE = 1
export const MATERIAL_TYPE_VIDEO = 2

export const MATERIAL_SOURCE_UPLOAD = 1
export const MATERIAL_SOURCE_AI = 2
export const MATERIAL_SOURCE_PROP = 3

export const PROP_CATEGORY_NAME = '道具'

export const MATERIAL_TYPE_OPTIONS = [
  { value: MATERIAL_TYPE_IMAGE, label: '图片' },
  { value: MATERIAL_TYPE_VIDEO, label: '视频' }
] as const

export const MATERIAL_SOURCE_OPTIONS = [
  { value: MATERIAL_SOURCE_UPLOAD, label: '上传', tag: 'primary' },
  { value: MATERIAL_SOURCE_AI, label: 'AI生成', tag: 'success' },
  { value: MATERIAL_SOURCE_PROP, label: '道具同步', tag: 'warning' }
] as const

export const getMaterialTypeLabel = (type?: number) =>
  MATERIAL_TYPE_OPTIONS.find((item) => item.value === type)?.label ?? '未知'

export const getMaterialSourceLabel = (source?: number) =>
  MATERIAL_SOURCE_OPTIONS.find((item) => item.value === source)?.label ?? '未知'

export const getMaterialSourceTag = (source?: number) =>
  MATERIAL_SOURCE_OPTIONS.find((item) => item.value === source)?.tag ?? 'info'
