<template>
  <div v-loading="loading">
    <template v-if="countersign">
      <el-descriptions :column="3" border>
        <el-descriptions-item label="会签模式">{{ modeLabel }}</el-descriptions-item>
        <el-descriptions-item label="本轮进度">
          {{ countersign.completed }} / {{ countersign.total }}
        </el-descriptions-item>
        <el-descriptions-item label="聚合结果">
          <el-tag :type="aggregateTag">{{ aggregateLabel }}</el-tag>
        </el-descriptions-item>
      </el-descriptions>
      <el-progress
        class="mt-12px"
        :percentage="progressPercent"
        :status="progressStatus"
        :stroke-width="12"
      />

      <ContentWrap title="审核人与本轮意见" class="mt-12px">
        <el-table :data="reviewerRows" size="small">
          <el-table-column label="序号" type="index" width="60" align="center" />
          <el-table-column label="审核人" prop="reviewerId" width="100" align="center" />
          <el-table-column label="决定" align="center" width="150">
            <template #default="{ row }">
              <el-tag v-if="row.decision" :type="row.decision === 'APPROVE' ? 'success' : 'danger'">
                {{ getDecisionLabel(row.decision) }}
              </el-tag>
              <el-tag v-else type="info">待审核</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="意见" prop="comment" min-width="180" show-overflow-tooltip />
          <el-table-column
            label="提交时间"
            prop="createTime"
            width="170"
            align="center"
            :formatter="dateFormatter"
          />
          <template #empty>暂无审核人</template>
        </el-table>
      </ContentWrap>

      <el-form label-width="100px" class="mt-12px">
        <el-form-item label="审核意见">
          <el-input
            v-model="comment"
            type="textarea"
            :rows="3"
            placeholder="请输入审核意见（驳回时必填）"
          />
        </el-form-item>
        <el-form-item v-if="returnOptions.length" label="驳回至">
          <el-select v-model="returnDecision" placeholder="请选择驳回目标节点" class="!w-320px">
            <el-option
              v-for="item in returnOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </el-form-item>
      </el-form>

      <div class="mt-12px" style="display: flex; justify-content: flex-end; gap: 8px">
        <el-button
          type="success"
          :loading="submitting"
          :disabled="detail?.frozen"
          @click="submit('APPROVE')"
        >
          通 过
        </el-button>
        <el-button
          type="danger"
          :loading="submitting"
          :disabled="detail?.frozen || !returnDecision"
          @click="submit(returnDecision)"
        >
          驳 回
        </el-button>
      </div>
    </template>
    <el-empty v-else description="该节点非会签节点" />
  </div>
</template>

<script setup lang="ts">
import { dateFormatter } from '@/utils/formatTime'
import {
  getLaunchTask,
  completeLaunchTask,
  type LaunchTaskDetailRespVO,
  type CountersignInfoVO
} from '@/api/flymoo/launchTask'
import { getDecisionLabel } from '../constants'

defineOptions({ name: 'FlymooCountersignPanel' })

const props = defineProps<{ taskId: string }>()
const emit = defineEmits<{ (e: 'success'): void }>()

const message = useMessage()

const loading = ref(false)
const submitting = ref(false)
const detail = ref<LaunchTaskDetailRespVO>()
const comment = ref('')
const returnDecision = ref('')

const countersign = computed<CountersignInfoVO | undefined>(() => detail.value?.countersign)
const modeLabel = computed(() => (countersign.value?.mode === 'SEQUENTIAL' ? '顺序会签' : '并行会签'))
const returnOptions = computed(() =>
  (detail.value?.allowedDecisions ?? [])
    .filter((decision) => decision.startsWith('RETURN_'))
    .map((decision) => ({ value: decision, label: getDecisionLabel(decision) }))
)
const aggregateLabel = computed(() => {
  const approved = countersign.value?.allApproved
  return approved === true ? '全员通过' : approved === false ? '存在驳回' : '进行中'
})
const aggregateTag = computed(() => {
  const approved = countersign.value?.allApproved
  return approved === true ? 'success' : approved === false ? 'danger' : 'info'
})
const progressPercent = computed(() => {
  const info = countersign.value
  if (!info || !info.total) return 0
  return Math.round((info.completed / info.total) * 100)
})
const progressStatus = computed<'success' | 'exception' | undefined>(() => {
  const approved = countersign.value?.allApproved
  return approved === true ? 'success' : approved === false ? 'exception' : undefined
})

interface ReviewerRow {
  reviewerId: number
  decision?: string
  comment?: string
  createTime?: number
}
const reviewerRows = computed<ReviewerRow[]>(() => {
  const info = countersign.value
  if (!info) return []
  return info.reviewerIds.map((reviewerId) => {
    const record = info.records.find((item) => item.operatorId === reviewerId)
    return {
      reviewerId,
      decision: record?.decision,
      comment: record?.comment,
      createTime: record?.createTime
    }
  })
})

const load = async () => {
  if (!props.taskId) return
  loading.value = true
  try {
    detail.value = await getLaunchTask(props.taskId)
    comment.value = ''
    returnDecision.value = returnOptions.value[0]?.value ?? ''
  } finally {
    loading.value = false
  }
}

const submit = async (decision: string) => {
  if (!detail.value) return
  if (!decision) {
    message.warning('请选择决定')
    return
  }
  if (decision !== 'APPROVE' && !comment.value.trim()) {
    message.warning('驳回时请填写审核意见')
    return
  }
  submitting.value = true
  try {
    await completeLaunchTask({
      taskId: detail.value.taskId,
      decision,
      comment: comment.value
    })
    message.success('办理成功')
    emit('success')
  } finally {
    submitting.value = false
  }
}

watch(() => props.taskId, load, { immediate: true })
defineExpose({ reload: load })
</script>