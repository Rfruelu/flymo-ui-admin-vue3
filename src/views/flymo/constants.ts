export const PROCESS_STATUS_OPTIONS = [
  { value: 10, label: '进行中', tag: 'primary' },
  { value: 20, label: '已完成', tag: 'success' },
  { value: 30, label: '已终止', tag: 'info' }
] as const

export const getProcessStatusLabel = (status?: number) =>
  PROCESS_STATUS_OPTIONS.find((item) => item.value === status)?.label ?? '未知'

export const getProcessStatusTag = (status?: number) =>
  PROCESS_STATUS_OPTIONS.find((item) => item.value === status)?.tag ?? 'info'

export const NODE_CODE_OPTIONS = [
  { value: 'SAMPLE_DELIVERY', label: '样衣交付' },
  { value: 'CONFIRM_SAMPLE', label: '样衣确认' },
  { value: 'STILL_PHOTO', label: '静物拍摄' },
  { value: 'STILL_IMAGE_COLOR_CORRECTION_ASSIGN', label: '静物图补色分配' },
  { value: 'STILL_IMAGE_COLOR_CORRECTION', label: '静物图补色' },
  { value: 'STILL_IMAGE_COLOR_CORRECTION_REVIEW', label: '静物图补色审核' },
  { value: 'COPY_OUTPUT', label: '文案输出' },
  { value: 'COPY_REVIEW', label: '文案审核' },
  { value: 'STYLING_PLAN_OUTPUT', label: '搭配方案输出' },
  { value: 'STYLING_PLAN_REVIEW', label: '搭配方案审核' },
  { value: 'IMAGE_GENERATION_ASSIGN', label: 'AI图片生成分配' },
  { value: 'IMAGE_GENERATION', label: 'AI图片生成' },
  { value: 'STILL_PHOTO_RESHOOT', label: '静物补拍' },
  { value: 'IMAGE_REVIEW_L1', label: '图片一审' },
  { value: 'IMAGE_GENERATION_AFTER_L1', label: '一审后图片生成' },
  { value: 'IMAGE_REVIEW_L2', label: '图片二审' },
  { value: 'RETOUCH_ASSIGN', label: '修图分配' },
  { value: 'RETOUCH', label: '修图' },
  { value: 'RETOUCH_REVIEW', label: '修图审核' },
  { value: 'STILL_IMAGE_RETOUCH_ASSIGN', label: '静物图修图分配' },
  { value: 'STILL_IMAGE_RETOUCH', label: '静物图修图' },
  { value: 'STILL_IMAGE_RETOUCH_REVIEW', label: '静物图修图审核' },
  { value: 'VIDEO_SCRIPT_PRODUCTION', label: '视频脚本制作' },
  { value: 'VIDEO_SCRIPT_REVIEW', label: '视频脚本审核' },
  { value: 'VIDEO_PRODUCTION', label: '视频制作' },
  { value: 'VIDEO_REVIEW', label: '视频审核' },
  { value: 'PAGE_PRODUCTION_ASSIGN', label: '页面制作分配' },
  { value: 'PAGE_PRODUCTION', label: '页面制作' },
  { value: 'PAGE_REVIEW', label: '页面审核' },
  { value: 'PAGE_LAUNCH_ASSIGN', label: '页面上新分配' },
  { value: 'PRODUCT_LAUNCH', label: '商品上新' },
  { value: 'MANUAL_PAGE_PRODUCTION_ASSIGN', label: '手动页面制作分配' },
  { value: 'MANUAL_PAGE_PRODUCTION', label: '手动页面制作' },
  { value: 'MANUAL_PAGE_REVIEW', label: '手动页面审核' },
  { value: 'MANUAL_PAGE_LAUNCH_ASSIGN', label: '手动页面上新分配' },
  { value: 'MANUAL_PRODUCT_LAUNCH', label: '手动商品上新' }
] as const

export const getNodeLabel = (code?: string) =>
  NODE_CODE_OPTIONS.find((item) => item.value === code)?.label ?? code ?? ''

export const getDecisionLabel = (decision: string) => {
  if (decision === 'APPROVE') return '通过'
  if (decision === 'RETURN') return '驳回'
  if (decision.startsWith('RETURN_')) return '驳回至' + getNodeLabel(decision.slice(7))
  return decision
}

/** 页面整改路线（后端 PageReworkRouteEnum）；STILL_PHOTO_RUNNING 为 BPMN 内部态，不可选 */
export const PAGE_REWORK_ROUTE_OPTIONS = [
  { value: 'COPY', label: '只重做文案' },
  { value: 'STILL_IMAGE_RETOUCH', label: '只重做静物图修图' },
  { value: 'STYLING_PLAN_REVIEW', label: '搭配方案审核起完整重做' },
  { value: 'STILL_PHOTO', label: '返回静物拍摄' }
] as const

export const getPageReworkRouteLabel = (route?: string) => {
  if (!route) return ''
  if (route === 'STILL_PHOTO_RUNNING') return '静物拍摄重做进行中'
  return PAGE_REWORK_ROUTE_OPTIONS.find((item) => item.value === route)?.label ?? route
}

/** 允许发起手动页面支线的节点（后端 isManualBranchAllowedNode；概设 §4.4：文案输出 ~ 模特图修图审核之间） */
export const MANUAL_BRANCH_ALLOWED_NODES = [
  'COPY_OUTPUT',
  'COPY_REVIEW',
  'STYLING_PLAN_OUTPUT',
  'STYLING_PLAN_REVIEW',
  'IMAGE_GENERATION_ASSIGN',
  'IMAGE_GENERATION',
  'IMAGE_REVIEW_L1',
  'IMAGE_GENERATION_AFTER_L1',
  'IMAGE_REVIEW_L2',
  'RETOUCH_ASSIGN',
  'RETOUCH',
  'RETOUCH_REVIEW'
]

/** 可触发静物图补拍的 AI 图片生成节点（后端 isReshootableNode） */
export const RESHOOT_NODES = ['IMAGE_GENERATION', 'IMAGE_GENERATION_AFTER_L1']

/** 样衣状态（后端 SampleStatusEnum，工单 044） */
export const SAMPLE_STATUS_OPTIONS = [
  { value: 10, label: '板房', tag: 'primary' },
  { value: 20, label: '拍摄', tag: 'warning' },
  { value: 30, label: '借出', tag: 'danger' },
  { value: 40, label: '归还', tag: 'success' },
  { value: 50, label: '退板', tag: 'info' }
] as const

export const getSampleStatusLabel = (status?: number) =>
  SAMPLE_STATUS_OPTIONS.find((item) => item.value === status)?.label ?? '未知'

export const getSampleStatusTag = (status?: number) =>
  SAMPLE_STATUS_OPTIONS.find((item) => item.value === status)?.tag ?? 'info'

/** 样衣流转动作（后端 SampleActionEnum） */
export const SAMPLE_ACTION_OPTIONS = [
  { value: 'CREATE', label: '创建' },
  { value: 'BORROW', label: '借出' },
  { value: 'SHOOT', label: '拍摄' },
  { value: 'RETURN', label: '归还' },
  { value: 'SHELVE', label: '归位' },
  { value: 'RETURN_BOARD', label: '退板' },
  { value: 'INVENTORY', label: '盘点' }
] as const

export const getSampleActionLabel = (action?: string) =>
  SAMPLE_ACTION_OPTIONS.find((item) => item.value === action)?.label ?? action ?? ''

/** 样衣盘点单状态（后端 SampleInventoryStatusEnum） */
export const SAMPLE_INVENTORY_STATUS_OPTIONS = [
  { value: 10, label: '进行中', tag: 'primary' },
  { value: 20, label: '已完成', tag: 'success' }
] as const

export const getSampleInventoryStatusTag = (status?: number) =>
  SAMPLE_INVENTORY_STATUS_OPTIONS.find((item) => item.value === status)?.tag ?? 'info'

/** 盘点差异类型（后端 SampleDiffTypeEnum） */
export const SAMPLE_DIFF_TYPE_TAGS: Record<
  string,
  'success' | 'warning' | 'danger' | 'info' | 'primary'
> = {
  NORMAL: 'success',
  LOCATION_DIFF: 'warning',
  MISSING: 'danger'
}