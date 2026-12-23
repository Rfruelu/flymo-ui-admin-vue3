import type {
  AiGenerationPlanMatrixDimensionVO,
  AiGenerationPlanMatrixVO
} from '@/api/flymoo/aiGeneration'

export const AI_GEN_TYPE_IMAGE = 1
export const AI_GEN_TYPE_VIDEO = 2

export const AI_CANDIDATE_SOURCE_ORIGINAL = 1
export const AI_CANDIDATE_SOURCE_GENERATED = 2
export const AI_CANDIDATE_SOURCE_REFINED = 3

export const AI_CANDIDATE_STATUS_CANDIDATE = 0
export const AI_CANDIDATE_STATUS_SELECTED = 1
export const AI_CANDIDATE_STATUS_DISCARDED = 2

const AI_CANDIDATE_SOURCE_OPTIONS = [
  { value: AI_CANDIDATE_SOURCE_ORIGINAL, label: '原始', tag: 'info' },
  { value: AI_CANDIDATE_SOURCE_GENERATED, label: '生成', tag: 'primary' },
  { value: AI_CANDIDATE_SOURCE_REFINED, label: '精修', tag: 'warning' }
] as const

const AI_CANDIDATE_STATUS_OPTIONS = [
  { value: AI_CANDIDATE_STATUS_CANDIDATE, label: '候选', tag: 'info' },
  { value: AI_CANDIDATE_STATUS_SELECTED, label: '已选用', tag: 'success' },
  { value: AI_CANDIDATE_STATUS_DISCARDED, label: '已弃用', tag: 'danger' }
] as const

export const getAiCandidateSourceLabel = (sourceType?: number) =>
  AI_CANDIDATE_SOURCE_OPTIONS.find((item) => item.value === sourceType)?.label ?? '未知'

export const getAiCandidateSourceTag = (sourceType?: number) =>
  AI_CANDIDATE_SOURCE_OPTIONS.find((item) => item.value === sourceType)?.tag ?? 'info'

export const getAiCandidateStatusLabel = (selectStatus?: number) =>
  AI_CANDIDATE_STATUS_OPTIONS.find((item) => item.value === selectStatus)?.label ?? '未知'

export const getAiCandidateStatusTag = (selectStatus?: number) =>
  AI_CANDIDATE_STATUS_OPTIONS.find((item) => item.value === selectStatus)?.tag ?? 'info'

export const AI_GEN_STATUS_PENDING = 10
export const AI_GEN_STATUS_RUNNING = 20
export const AI_GEN_STATUS_SUCCEEDED = 30
export const AI_GEN_STATUS_FAILED = 40
export const AI_GEN_STATUS_CANCELED = 50
export const AI_GEN_STATUS_OUTCOME_UNKNOWN = 60

export const AI_GEN_STATUS_OPTIONS = [
  { value: AI_GEN_STATUS_PENDING, label: '待提交', tag: 'info' },
  { value: AI_GEN_STATUS_RUNNING, label: '生成中', tag: 'primary' },
  { value: AI_GEN_STATUS_SUCCEEDED, label: '已成功', tag: 'success' },
  { value: AI_GEN_STATUS_FAILED, label: '已失败', tag: 'danger' },
  { value: AI_GEN_STATUS_CANCELED, label: '已取消', tag: 'warning' },
  { value: AI_GEN_STATUS_OUTCOME_UNKNOWN, label: '结果未知', tag: 'danger' }
] as const

export const getAiGenStatusLabel = (status?: number) =>
  AI_GEN_STATUS_OPTIONS.find((item) => item.value === status)?.label ?? '未知'

export const getAiGenStatusTag = (status?: number) =>
  AI_GEN_STATUS_OPTIONS.find((item) => item.value === status)?.tag ?? 'info'

export const isAiGenTerminalStatus = (status?: number) =>
  status === AI_GEN_STATUS_SUCCEEDED ||
  status === AI_GEN_STATUS_FAILED ||
  status === AI_GEN_STATUS_CANCELED ||
  status === AI_GEN_STATUS_OUTCOME_UNKNOWN

export const AI_GEN_RATIO_OPTIONS = ['1:1', '3:4', '4:3', '16:9', '9:16'] as const

export const AI_GEN_MAX_COUNT = 10

// 超分专用模型不作为生成选项（详设 §5.8.2：wanx2.1-imageedit 只服务超分）
export const AI_GEN_UPSCALE_MODEL = 'wanx2.1-imageedit'

export const AI_GEN_POLL_INTERVAL_MS = 3000

// 视频时长支持值（后端 AiGenerationServiceImpl.VIDEO_DURATIONS，超界即拒）
export const AI_GEN_VIDEO_DURATIONS = [5, 10, 15] as const

// 能力矩阵未下发 refRoles 时的首尾帧兜底上限（1 张首帧、1 张尾帧）
export const AI_GEN_VIDEO_MAX_REFS = 2

// 素材库图片可作为参考素材的角色（音频/视频角色见 006 素材类型扩展）
export const AI_GEN_IMAGE_REF_ROLES = ['first_frame', 'last_frame', 'reference_image'] as const

const AI_GEN_REF_ROLE_LABELS: Record<string, string> = {
  first_frame: '首帧',
  last_frame: '尾帧',
  reference_image: '参考图',
  reference_video: '参考视频',
  reference_audio: '参考音频',
  driving_audio: '驱动音频',
  first_clip: '首片段'
}

export const getAiGenRefRoleLabel = (role?: string) =>
  (role && AI_GEN_REF_ROLE_LABELS[role]) || role || '未指定角色'

// 视频模型平台标识（后端 AiPlatformEnum：DouBao=火山方舟 Seedance，TongYi=百炼通义万相）
export const AI_GEN_VIDEO_PLATFORMS = ['DouBao', 'TongYi'] as const

// 走 AI 视频生成面板的节点（其余生成节点走图片面板）
export const AI_GEN_VIDEO_NODES = ['VIDEO_PRODUCTION'] as const

export const isAiGenVideoNode = (nodeCode?: string) =>
  !!nodeCode && (AI_GEN_VIDEO_NODES as readonly string[]).includes(nodeCode)

export const AI_GEN_MATRIX_DIMENSION_PRESETS = [
  { value: 'color', label: '颜色' },
  { value: 'scene', label: '场景' },
  { value: 'model', label: '模特' },
  { value: 'composition', label: '构图' },
  { value: 'ratio', label: '比例' }
] as const

export const getAiGenMatrixDimensionLabel = (dimension?: string, label?: string) => {
  if (label && label.trim()) return label.trim()
  return (
    AI_GEN_MATRIX_DIMENSION_PRESETS.find((item) => item.value === dimension)?.label ??
    dimension ??
    ''
  )
}

export const normalizeAiGenerationMatrix = (
  matrix?: AiGenerationPlanMatrixVO
): AiGenerationPlanMatrixVO | undefined => {
  if (!matrix?.dimensions?.length) return undefined
  const dimensions: AiGenerationPlanMatrixDimensionVO[] = matrix.dimensions
    .map((dim) => {
      const values = (dim.values ?? [])
        .map((raw) => {
          const value = (raw?.value ?? '').toString().trim()
          if (!value) return undefined
          const label = raw?.label?.toString().trim()
          const prompt = raw?.prompt?.toString().trim()
          const ratio = raw?.params?.ratio?.toString().trim()
          const item: { value: string; label?: string; prompt?: string; params?: { ratio: string } } = {
            value
          }
          if (label) item.label = label
          if (prompt) item.prompt = prompt
          if (ratio) item.params = { ratio }
          return item
        })
        .filter((item): item is NonNullable<typeof item> => !!item)
      return {
        dimension: (dim.dimension ?? '').toString().trim(),
        label: dim.label?.trim() || undefined,
        values
      }
    })
    .filter((dim) => dim.dimension && dim.values.length > 0)
  return dimensions.length > 0 ? { dimensions } : undefined
}

export const formatAiGenMatrixValues = (
  matrix: AiGenerationPlanMatrixVO | undefined,
  matrixValues?: Record<string, string>
) => {
  if (!matrixValues || Object.keys(matrixValues).length === 0) return ''
  const entries = Object.entries(matrixValues)
  return entries
    .map(([dimension, value]) => {
      const dim = matrix?.dimensions?.find((item) => item.dimension === dimension)
      const valueConfig = dim?.values?.find((item) => item.value === value)
      const dimLabel = getAiGenMatrixDimensionLabel(dimension, dim?.label)
      const valueLabel = valueConfig?.label?.trim() || value
      return `${dimLabel}：${valueLabel}`
    })
    .join(' / ')
}

export const getAiGenCallStatusLabel = (status?: string) => {
  if (status === 'STARTED') return '进行中'
  if (status === 'SUCCEEDED') return '已成功'
  if (status === 'FAILED') return '已失败'
  if (status === 'OUTCOME_UNKNOWN') return '结果未知'
  return status || '未知'
}

export const getAiGenCallStatusTag = (status?: string): 'success' | 'danger' | 'info' => {
  if (status === 'SUCCEEDED') return 'success'
  if (status === 'FAILED' || status === 'OUTCOME_UNKNOWN') return 'danger'
  return 'info'
}