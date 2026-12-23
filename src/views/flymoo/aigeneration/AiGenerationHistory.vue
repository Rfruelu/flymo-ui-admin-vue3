<template>
  <ContentWrap title="批次历史" class="mt-12px">
    <div class="mb-10px flex items-center justify-between">
      <span class="text-13px text-gray-500">共 {{ list.length }} 条</span>
      <el-button size="small" :loading="loading" @click="getList">
        <Icon icon="ep:refresh" class="mr-5px" />刷 新
      </el-button>
    </div>
    <el-table v-loading="loading" :data="list" size="small">
      <el-table-column label="任务 ID" align="center" prop="id" width="90" />
      <el-table-column label="状态" align="center" prop="status" width="100">
        <template #default="{ row }">
          <el-tag :type="getAiGenStatusTag(row.status)">{{ getAiGenStatusLabel(row.status) }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="参数" align="center" min-width="140">
        <template #default="{ row }">
          <span v-if="row.genType === AI_GEN_TYPE_VIDEO">
            {{ row.params?.ratio }} / {{ row.params?.durationSeconds }} 秒 /
            {{ row.params?.audioEnabled ? '有声' : '静音' }}
          </span>
          <span v-else>
            {{ row.params?.sizeTier }} / {{ row.params?.ratio }} / {{ row.params?.count }} 张
          </span>
        </template>
      </el-table-column>
      <el-table-column label="模型 ID" align="center" prop="modelId" width="90" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        width="170"
        :formatter="dateFormatter"
      />
      <el-table-column
        label="失败原因"
        align="center"
        prop="errorMsg"
        min-width="160"
        show-overflow-tooltip
      />
      <el-table-column label="操作" align="center" width="260" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="emit('view', row)">查看</el-button>
          <el-button link type="primary" @click="handleRefresh(row)">刷新</el-button>
          <el-button link type="primary" @click="openSnapshot(row)">快照</el-button>
          <el-button
            v-if="
              row.status === AI_GEN_STATUS_FAILED ||
              row.status === AI_GEN_STATUS_OUTCOME_UNKNOWN
            "
            link
            :type="row.status === AI_GEN_STATUS_OUTCOME_UNKNOWN ? 'danger' : 'primary'"
            v-hasPermi="['flymoo:ai-generation:update']"
            @click="handleRetry(row)"
          >
            {{ row.status === AI_GEN_STATUS_OUTCOME_UNKNOWN ? '确认重试' : '重试' }}
          </el-button>
          <el-button
            v-if="row.status === AI_GEN_STATUS_PENDING || row.status === AI_GEN_STATUS_RUNNING"
            link
            type="danger"
            v-hasPermi="['flymoo:ai-generation:cancel']"
            @click="handleCancel(row)"
          >
            取消
          </el-button>
        </template>
      </el-table-column>
      <template #empty>暂无生成记录</template>
    </el-table>
  </ContentWrap>

  <AiGenerationCallDrawer v-model="snapshotVisible" :task-id="snapshotTaskId" />
  <AiRetryConfirmDialog
    v-model="retryDialogVisible"
    mode="unknown"
    :loading="retrying"
    @confirm="handleRetryConfirm"
  />
</template>

<script setup lang="ts">
import * as AiGenerationApi from '@/api/flymoo/aiGeneration'
import { dateFormatter } from '@/utils/formatTime'
import AiGenerationCallDrawer from './AiGenerationCallDrawer.vue'
import AiRetryConfirmDialog from './AiRetryConfirmDialog.vue'
import {
  AI_GEN_STATUS_FAILED,
  AI_GEN_STATUS_OUTCOME_UNKNOWN,
  AI_GEN_STATUS_PENDING,
  AI_GEN_STATUS_RUNNING,
  AI_GEN_TYPE_VIDEO,
  getAiGenStatusLabel,
  getAiGenStatusTag
} from './constants'

defineOptions({ name: 'FlymooAiGenerationHistory' })

const props = defineProps<{
  processId: number
  nodeCode: string
}>()
const emit = defineEmits<{
  view: [task: AiGenerationApi.AiGenerationRespVO]
  changed: [taskId: number]
}>()

const message = useMessage()

const loading = ref(false)
const list = ref<AiGenerationApi.AiGenerationRespVO[]>([])
const snapshotVisible = ref(false)
const snapshotTaskId = ref(0)
const retryDialogVisible = ref(false)
const retrying = ref(false)
const retryTarget = ref<AiGenerationApi.AiGenerationRespVO>()

const getList = async () => {
  loading.value = true
  try {
    list.value = await AiGenerationApi.getAiGenerationList(props.processId, props.nodeCode)
  } finally {
    loading.value = false
  }
}

const replaceRow = (task: AiGenerationApi.AiGenerationRespVO) => {
  const index = list.value.findIndex((item) => item.id === task.id)
  if (index >= 0) list.value[index] = task
}

const handleRefresh = async (row: AiGenerationApi.AiGenerationRespVO) => {
  const task = await AiGenerationApi.refreshAiGeneration(row.id)
  replaceRow(task)
  emit('changed', task.id)
}

const openSnapshot = (row: AiGenerationApi.AiGenerationRespVO) => {
  snapshotTaskId.value = row.id
  snapshotVisible.value = true
}

const retryTask = async (
  row: AiGenerationApi.AiGenerationRespVO,
  options: AiGenerationApi.AiGenerationRetryOptions = {}
) => {
  retrying.value = true
  try {
    await AiGenerationApi.retryAiGeneration(row.id, options)
    message.success('已重新提交生成')
    retryDialogVisible.value = false
    await getList()
    emit('changed', row.id)
  } finally {
    retrying.value = false
  }
}

const handleRetry = async (row: AiGenerationApi.AiGenerationRespVO) => {
  if (row.status === AI_GEN_STATUS_OUTCOME_UNKNOWN) {
    retryTarget.value = row
    retryDialogVisible.value = true
    return
  }
  await retryTask(row)
}

const handleRetryConfirm = async (payload: {
  confirmedUnknownBilling?: boolean
  confirmReason?: string
}) => {
  if (!retryTarget.value) return
  await retryTask(retryTarget.value, payload)
}

const handleCancel = async (row: AiGenerationApi.AiGenerationRespVO) => {
  try {
    await message.confirm(`确认取消任务 #${row.id} 吗？`)
  } catch {
    return
  }
  await AiGenerationApi.cancelAiGeneration(row.id)
  message.success('任务已取消')
  await getList()
  emit('changed', row.id)
}

watch(
  () => [props.processId, props.nodeCode],
  () => getList()
)

onMounted(getList)

defineExpose({ refresh: getList })
</script>