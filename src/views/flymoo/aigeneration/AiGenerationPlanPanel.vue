<template>
  <div>
    <div class="mb-10px flex flex-wrap items-center gap-10px">
      <el-tag :type="planStatusTag(props.plan.status)">
        {{ planStatusLabel(props.plan.status) }}
      </el-tag>
      <span class="text-13px text-gray-500">
        计划 #{{ props.plan.id }} · 共 {{ props.plan.itemCount ?? props.plan.items?.length ?? 0 }} 个条目
      </span>
      <el-tag
        v-if="props.plan.requiresSecondaryApproval"
        size="small"
        type="danger"
        effect="plain"
      >
        超过阈值 {{ props.plan.approvalThreshold }}，需二次审批
      </el-tag>
      <span v-if="props.plan.approvedAt" class="text-12px text-gray-400">
        审批时间：{{ formatDate(props.plan.approvedAt) }}
      </span>
      <span v-if="props.plan.secondaryApprovedAt" class="text-12px text-gray-400">
        二次审批时间：{{ formatDate(props.plan.secondaryApprovedAt) }}
      </span>
      <div class="flex-1"></div>
      <el-button
        v-if="props.mode === 'execution'"
        size="small"
        :loading="refreshing"
        @click="handleRefresh"
      >
        <Icon icon="ep:refresh" class="mr-5px" />刷新计划
      </el-button>
    </div>

    <el-alert
      v-if="props.mode === 'approval' && props.plan.status === 'PENDING_SECONDARY_APPROVAL'"
      type="error"
      :closable="false"
      show-icon
      class="mb-10px"
      title="该计划条目数超过审批阈值，正在等待二次审批。"
      description="二次审批通过后才会创建任务并派发执行并可能产生 Provider 费用。"
    />
    <el-alert
      v-else-if="props.mode === 'approval'"
      type="warning"
      :closable="false"
      show-icon
      class="mb-10px"
      title="预览阶段仅保存生成计划与快照，尚未创建任务、尚未调用付费 Provider。"
      :description="
        props.plan.requiresSecondaryApproval
          ? `该计划共 ${props.plan.itemCount ?? props.plan.items?.length ?? 0} 项，超过阈值 ${props.plan.approvalThreshold}：首次确认后需二次审批才会创建任务并派发执行。`
          : '点击「确认审批并生成」后将按条目创建任务并派发执行，可能产生 Provider 费用。'
      "
    />

    <div v-if="props.plan.matrix?.dimensions?.length" class="mb-10px flex flex-wrap items-center gap-8px">
      <span class="text-12px text-gray-500">批量矩阵：</span>
      <el-tag v-for="dim in props.plan.matrix.dimensions" :key="dim.dimension" size="small" type="info">
        {{ dim.label || getAiGenMatrixDimensionLabel(dim.dimension) }}（{{ dim.values.length }}）：{{
          dim.values.map((v) => v.label || v.value).join(' / ')
        }}
      </el-tag>
    </div>

    <el-table :data="props.plan.items ?? []" size="small" border>
      <el-table-column label="条目" min-width="100">
        <template #default="{ row }">
          <span>{{ row.label || `条目${(row.itemIndex ?? 0) + 1}` }}</span>
        </template>
      </el-table-column>
      <el-table-column
        v-if="props.plan.matrix?.dimensions?.length"
        label="矩阵取值"
        min-width="140"
      >
        <template #default="{ row }">
          <span>{{ formatAiGenMatrixValues(props.plan.matrix, row.matrixValues) || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="参数" min-width="150">
        <template #default="{ row }">
          <span v-if="(row.genType ?? props.plan.genType) === AI_GEN_TYPE_VIDEO">
            {{ row.params?.ratio }} / {{ row.params?.durationSeconds }} 秒 /
            {{ row.params?.audioEnabled ? '有声' : '静音' }}
            <template v-if="row.params?.negativePrompt"> · 负面词：{{ row.params.negativePrompt }}</template>
            <template v-if="row.params?.seed != null"> · 种子：{{ row.params.seed }}</template>
          </span>
          <span v-else-if="row.params?.function">
            {{ row.params.function }} / {{ row.params.n ?? 1 }} 张
            <template v-if="row.params?.negativePrompt"> · 负面词：{{ row.params.negativePrompt }}</template>
            <template v-if="row.params?.seed != null"> · 种子：{{ row.params.seed }}</template>
          </span>
          <span v-else>
            {{ row.params?.sizeTier }} / {{ row.params?.ratio }} / {{ row.params?.count }} 张
            <template v-if="row.params?.negativePrompt"> · 负面词：{{ row.params.negativePrompt }}</template>
            <template v-if="row.params?.seed != null"> · 种子：{{ row.params.seed }}</template>
          </span>
        </template>
      </el-table-column>
      <el-table-column label="提示词快照" min-width="180" show-overflow-tooltip>
        <template #default="{ row }">
          <div v-if="row.promptTemplateCode" class="text-12px text-gray-400">
            {{ row.promptTemplateCode }} v{{ row.promptVersion ?? 0 }}
            <span v-if="row.promptNegativePrompt"> · 负面词：{{ row.promptNegativePrompt }}</span>
          </div>
          <span>{{ row.promptSnapshot || row.prompt || '-' }}</span>
        </template>
      </el-table-column>
      <el-table-column label="参考素材" min-width="100">
        <template #default="{ row }">
          <span v-if="row.refMaterialIds?.length">{{ refMaterialDisplay(row) }}</span>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="任务" min-width="150">
        <template #default="{ row }">
          <template v-if="row.taskId && row.taskId > 0">
            <div class="flex items-center gap-5px">
              <span class="text-12px text-gray-500">#{{ row.taskId }}</span>
              <el-tag v-if="row.taskStatus" size="small" :type="getAiGenStatusTag(row.taskStatus)">
                {{ getAiGenStatusLabel(row.taskStatus) }}
              </el-tag>
            </div>
            <div
              v-if="row.taskErrorMsg"
              class="mt-2px truncate text-12px text-red-500"
              :title="row.taskErrorMsg"
            >
              {{ row.taskErrorMsg }}
            </div>
          </template>
          <span v-else class="text-12px text-gray-400">尚未创建任务</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" min-width="200" fixed="right">
        <template #default="{ row }">
          <template v-if="row.taskId && row.taskId > 0">
            <el-button link type="primary" @click="emit('viewTask', row.taskId)">查看</el-button>
            <el-button link type="primary" @click="emit('snapshot', row.taskId)">快照</el-button>
            <el-button
              v-if="row.taskStatus === AI_GEN_STATUS_FAILED"
              link
              type="primary"
              v-hasPermi="['flymoo:ai-generation:update']"
              @click="handleItemRetry(row)"
            >
              重试
            </el-button>
            <el-button
              v-else-if="row.taskStatus === AI_GEN_STATUS_OUTCOME_UNKNOWN"
              link
              type="danger"
              v-hasPermi="['flymoo:ai-generation:update']"
              @click="handleItemRetry(row)"
            >
              确认重试
            </el-button>
            <el-button
              v-else-if="row.taskStatus === AI_GEN_STATUS_SUCCEEDED"
              link
              type="warning"
              v-hasPermi="['flymoo:ai-generation:update']"
              @click="handleItemRetry(row)"
            >
              重跑
            </el-button>
          </template>
          <span v-else class="text-12px text-gray-400">-</span>
        </template>
      </el-table-column>
    </el-table>

    <div
      v-if="
        props.mode === 'approval' &&
        (props.plan.status === 'PENDING_APPROVAL' ||
          props.plan.status === 'PENDING_SECONDARY_APPROVAL')
      "
      class="mt-12px flex justify-end gap-8px"
    >
      <el-button
        :loading="canceling"
        v-hasPermi="['flymoo:ai-generation:cancel']"
        @click="handleCancelPlan"
      >
        取消计划
      </el-button>
      <el-button
        v-if="props.plan.status === 'PENDING_SECONDARY_APPROVAL'"
        type="danger"
        :loading="approving"
        v-hasPermi="['flymoo:ai-generation:create']"
        @click="handleSecondApprove"
      >
        二次审批并生成
      </el-button>
      <el-button
        v-else
        type="primary"
        :loading="approving"
        v-hasPermi="['flymoo:ai-generation:create']"
        @click="handleApprove"
      >
        {{ props.plan.requiresSecondaryApproval ? '提交首次审批' : '确认审批并生成' }}
      </el-button>
    </div>

    <div
      v-if="
        props.mode === 'execution' &&
        props.plan.status === 'APPROVED' &&
        hasFailedItems
      "
      class="mt-12px flex justify-end"
    >
      <el-button
        type="warning"
        :loading="retryingFailed"
        v-hasPermi="['flymoo:ai-generation:update']"
        @click="handleRetryFailed"
      >
        仅重试失败项（{{ failedItemCount }}）
      </el-button>
    </div>

    <div v-if="props.mode === 'execution' && callSummary" class="mt-14px">
      <div class="mb-8px flex flex-wrap items-center gap-8px">
        <span class="text-13px font-semibold text-gray-700">计划账本汇总</span>
        <el-tag size="small" type="info">总计 {{ callSummary.totalCalls }}</el-tag>
        <el-tag size="small" type="warning">进行中 {{ callSummary.startedCalls }}</el-tag>
        <el-tag size="small" type="success">成功 {{ callSummary.succeededCalls }}</el-tag>
        <el-tag size="small" type="danger">失败 {{ callSummary.failedCalls }}</el-tag>
        <el-tag size="small" type="danger" effect="plain">
          结果未知 {{ callSummary.outcomeUnknownCalls }}
        </el-tag>
        <div class="flex-1"></div>
        <el-button size="small" :loading="loadingCalls" @click="loadCallSummary">
          <Icon icon="ep:refresh" class="mr-5px" />刷新账本
        </el-button>
      </div>
      <el-table :data="callSummary.items" size="small" border>
        <el-table-column label="条目" min-width="120">
          <template #default="{ row }">
            <span>{{ row.label || `条目${(row.itemIndex ?? 0) + 1}` }}</span>
            <span v-if="row.taskId" class="ml-4px text-12px text-gray-400">#{{ row.taskId }}</span>
          </template>
        </el-table-column>
        <el-table-column
          v-if="props.plan.matrix?.dimensions?.length"
          label="矩阵取值"
          min-width="140"
        >
          <template #default="{ row }">
            <span>{{ formatAiGenMatrixValues(props.plan.matrix, row.matrixValues) || '-' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="任务状态" min-width="100">
          <template #default="{ row }">
            <el-tag v-if="row.taskStatus" size="small" :type="getAiGenStatusTag(row.taskStatus)">
              {{ getAiGenStatusLabel(row.taskStatus) }}
            </el-tag>
            <span v-else class="text-12px text-gray-400">-</span>
          </template>
        </el-table-column>
        <el-table-column label="调用次数（成功/失败/未知）" min-width="180">
          <template #default="{ row }">
            <span>{{ row.totalCalls }}（{{ row.succeededCalls }}/{{ row.failedCalls }}/{{ row.outcomeUnknownCalls }}）</span>
          </template>
        </el-table-column>
        <el-table-column label="调用明细" min-width="220" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="!row.calls?.length" class="text-12px text-gray-400">-</span>
            <span v-for="call in row.calls" :key="call.id" class="mr-8px text-12px">
              #{{ call.id }} {{ getAiGenCallStatusLabel(call.status) }}
              <template v-if="call.errorMsg">（{{ call.errorMsg }}）</template>
            </span>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <AiRetryConfirmDialog
      v-model="retryDialogVisible"
      :mode="retryMode"
      :loading="retrying"
      @confirm="handleRetryConfirm"
    />
  </div>
</template>

<script setup lang="ts">
import * as AiGenerationApi from '@/api/flymoo/aiGeneration'
import { formatDate } from '@/utils/formatTime'
import AiRetryConfirmDialog from './AiRetryConfirmDialog.vue'
import {
  AI_GEN_POLL_INTERVAL_MS,
  AI_GEN_STATUS_FAILED,
  AI_GEN_STATUS_OUTCOME_UNKNOWN,
  AI_GEN_STATUS_SUCCEEDED,
  AI_GEN_TYPE_VIDEO,
  getAiGenCallStatusLabel,
  getAiGenMatrixDimensionLabel,
  getAiGenRefRoleLabel,
  getAiGenStatusLabel,
  getAiGenStatusTag,
  formatAiGenMatrixValues,
  isAiGenTerminalStatus
} from './constants'

defineOptions({ name: 'FlymooAiGenerationPlanPanel' })

const props = withDefaults(
  defineProps<{
    plan: AiGenerationApi.AiGenerationPlanRespVO
    mode?: 'approval' | 'execution'
  }>(),
  { mode: 'execution' }
)

const emit = defineEmits<{
  'update:plan': [plan: AiGenerationApi.AiGenerationPlanRespVO]
  approved: [plan: AiGenerationApi.AiGenerationPlanRespVO]
  canceled: [planId: number]
  changed: []
  viewTask: [taskId: number]
  snapshot: [taskId: number]
}>()

const message = useMessage()

const refMaterialDisplay = (row: AiGenerationApi.AiGenerationPlanItemRespVO) => {
  const roles = row.params?.refRoles ?? []
  return (row.refMaterialIds ?? [])
    .map((id, index) => (roles[index] ? `${id}(${getAiGenRefRoleLabel(roles[index])})` : `${id}`))
    .join(', ')
}

const approving = ref(false)
const canceling = ref(false)
const refreshing = ref(false)
const retrying = ref(false)
const retryingFailed = ref(false)
const loadingCalls = ref(false)
const callSummary = ref<AiGenerationApi.AiGenerationPlanCallSummaryRespVO>()
const retryDialogVisible = ref(false)
const retryMode = ref<'unknown' | 'overwrite'>('unknown')
const retryTarget = ref<AiGenerationApi.AiGenerationPlanItemRespVO>()

const planStatusLabel = (status?: string) => {
  if (status === 'PENDING_APPROVAL') return '待审批'
  if (status === 'PENDING_SECONDARY_APPROVAL') return '待二次审批'
  if (status === 'APPROVED') return '已审批'
  if (status === 'CANCELED') return '已取消'
  return status || '未知'
}

const planStatusTag = (status?: string): 'success' | 'info' | 'warning' => {
  if (status === 'APPROVED') return 'success'
  if (status === 'CANCELED') return 'info'
  return 'warning'
}

const hasNonTerminalItems = computed(() =>
  (props.plan.items ?? []).some(
    (item) => item.taskStatus != null && !isAiGenTerminalStatus(item.taskStatus)
  )
)

const failedItemCount = computed(
  () =>
    (props.plan.items ?? []).filter(
      (item) => item.taskId && item.taskId > 0 && item.taskStatus === AI_GEN_STATUS_FAILED
    ).length
)
const hasFailedItems = computed(() => failedItemCount.value > 0)

const loadCallSummary = async () => {
  if (props.mode !== 'execution' || !props.plan?.id) return
  loadingCalls.value = true
  try {
    callSummary.value = await AiGenerationApi.getAiGenerationPlanCalls(props.plan.id)
  } finally {
    loadingCalls.value = false
  }
}

const fetchPlan = async () => {
  const latest = await AiGenerationApi.getAiGenerationPlan(props.plan.id)
  emit('update:plan', latest)
  return latest
}

const handleRefresh = async () => {
  refreshing.value = true
  try {
    await fetchPlan()
    await loadCallSummary()
  } finally {
    refreshing.value = false
  }
}

const handleApprove = async () => {
  approving.value = true
  try {
    await AiGenerationApi.approveAiGenerationPlan(props.plan.id)
    const latest = await AiGenerationApi.getAiGenerationPlan(props.plan.id)
    emit('update:plan', latest)
    if (latest.status === 'PENDING_SECONDARY_APPROVAL') {
      message.info('计划条目数超过审批阈值，已提交二次审批，尚未创建任务')
      return
    }
    emit('approved', latest)
  } finally {
    approving.value = false
  }
}

const handleSecondApprove = async () => {
  try {
    await message.confirm(
      `该计划共 ${props.plan.itemCount ?? props.plan.items?.length ?? 0} 个条目，二次审批通过后将创建任务并派发执行，可能产生 Provider 费用。确认继续吗？`
    )
  } catch {
    return
  }
  approving.value = true
  try {
    await AiGenerationApi.secondApproveAiGenerationPlan(props.plan.id)
    const latest = await AiGenerationApi.getAiGenerationPlan(props.plan.id)
    emit('update:plan', latest)
    emit('approved', latest)
  } finally {
    approving.value = false
  }
}

const handleRetryFailed = async () => {
  retryingFailed.value = true
  try {
    const count = await AiGenerationApi.retryAiGenerationPlanFailed(props.plan.id)
    message.success(count > 0 ? `已提交 ${count} 个失败条目重跑` : '当前没有失败条目可重跑')
    emit('changed')
    await fetchPlan()
    await loadCallSummary()
  } finally {
    retryingFailed.value = false
  }
}

const handleCancelPlan = async () => {
  try {
    await message.confirm('确认取消该生成计划吗？取消后不会创建任务。')
  } catch {
    return
  }
  canceling.value = true
  try {
    await AiGenerationApi.cancelAiGenerationPlan(props.plan.id)
    message.success('生成计划已取消')
    emit('canceled', props.plan.id)
  } finally {
    canceling.value = false
  }
}

const retryItem = async (
  row: AiGenerationApi.AiGenerationPlanItemRespVO,
  extra: Omit<AiGenerationApi.AiGenerationPlanItemRetryReqVO, 'planItemId'>
) => {
  retrying.value = true
  try {
    await AiGenerationApi.retryAiGenerationPlanItem({ planItemId: row.id, ...extra })
    message.success('已提交该条目重跑')
    retryDialogVisible.value = false
    emit('changed')
    await fetchPlan()
    await loadCallSummary()
  } finally {
    retrying.value = false
  }
}

const handleItemRetry = async (row: AiGenerationApi.AiGenerationPlanItemRespVO) => {
  if (row.taskStatus === AI_GEN_STATUS_OUTCOME_UNKNOWN) {
    retryTarget.value = row
    retryMode.value = 'unknown'
    retryDialogVisible.value = true
    return
  }
  if (row.taskStatus === AI_GEN_STATUS_SUCCEEDED) {
    retryTarget.value = row
    retryMode.value = 'overwrite'
    retryDialogVisible.value = true
    return
  }
  if (row.taskStatus === AI_GEN_STATUS_FAILED) {
    await retryItem(row, {})
  }
}

const handleRetryConfirm = async (payload: {
  confirmedUnknownBilling?: boolean
  confirmReason?: string
  confirmedOverwrite?: boolean
}) => {
  if (!retryTarget.value) return
  await retryItem(retryTarget.value, payload)
}

let pollTimer: number | undefined
const stopPolling = () => {
  if (pollTimer !== undefined) {
    window.clearInterval(pollTimer)
    pollTimer = undefined
  }
}

const syncPolling = () => {
  if (props.mode === 'execution' && hasNonTerminalItems.value) {
    if (pollTimer !== undefined) return
    pollTimer = window.setInterval(async () => {
      try {
        const latest = await AiGenerationApi.getAiGenerationPlan(props.plan.id)
        emit('update:plan', latest)
        await loadCallSummary()
      } catch {
        stopPolling()
      }
    }, AI_GEN_POLL_INTERVAL_MS)
  } else {
    stopPolling()
  }
}

watch(
  () => [
    props.mode,
    props.plan?.id,
    props.plan?.items?.map((item) => item.taskStatus ?? 0).join(',')
  ],
  syncPolling,
  { immediate: true }
)

watch(
  () => [props.mode, props.plan?.id, props.plan?.status],
  () => {
    if (props.mode === 'execution' && props.plan?.id) {
      loadCallSummary().catch(() => {})
    } else {
      callSummary.value = undefined
    }
  },
  { immediate: true }
)

onBeforeUnmount(stopPolling)
</script>
