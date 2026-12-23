<template>
  <div v-loading="loading">
    <el-alert
      v-if="detail?.frozen"
      class="mb-12px"
      type="warning"
      :closable="false"
      show-icon
      title="视频审核未通过，上新任务冻结中"
      description="冻结期仅可驳回，不可通过；视频审核通过后本任务自动解锁，无需重建。"
    />

    <el-descriptions :column="3" border>
      <el-descriptions-item label="分支">{{ branchLabel }}</el-descriptions-item>
      <el-descriptions-item label="平台进度">
        {{ approvedCount }} / {{ platforms.length }} 已通过
      </el-descriptions-item>
      <el-descriptions-item label="状态">
        <el-tag :type="detail?.frozen ? 'warning' : 'success'">
          {{ detail?.frozen ? '冻结' : '可审核' }}
        </el-tag>
      </el-descriptions-item>
    </el-descriptions>

    <ContentWrap title="平台列表" class="mt-12px">
      <el-table :data="platforms" size="small">
        <el-table-column label="平台" prop="platformCode" width="120" align="center" />
        <el-table-column label="负责人" prop="assigneeId" width="100" align="center" />
        <el-table-column
          label="截止时间"
          prop="deadline"
          width="170"
          align="center"
          :formatter="dateFormatter"
        />
        <el-table-column label="决定" align="center" width="120">
          <template #default="{ row }">
            <el-tag v-if="row.decision === 'APPROVE'" type="success">通过</el-tag>
            <el-tag v-else-if="row.decision === 'RETURN'" type="danger">驳回</el-tag>
            <el-tag v-else type="info">待审核</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="意见" prop="comment" min-width="160" show-overflow-tooltip />
        <el-table-column
          label="审核时间"
          prop="reviewTime"
          width="170"
          align="center"
          :formatter="dateFormatter"
        />
        <template #empty>暂无平台审核行</template>
      </el-table>
    </ContentWrap>

    <el-form label-width="100px" class="mt-12px">
      <el-form-item label="办理平台" required>
        <el-select v-model="platformCode" placeholder="请选择本任务办理的平台" class="!w-320px">
          <el-option
            v-for="item in platforms"
            :key="item.platformCode"
            :label="item.decision ? `${item.platformCode}（已${getDecisionLabel(item.decision)}）` : item.platformCode"
            :value="item.platformCode"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="审核意见">
        <el-input
          v-model="comment"
          type="textarea"
          :rows="3"
          placeholder="请输入审核意见（驳回时必填）"
        />
      </el-form-item>
      <el-form-item label="驳回路线">
        <el-checkbox v-model="returnToStylingPlan">
          驳回至搭配方案输出（提前结束全部平台任务）
        </el-checkbox>
      </el-form-item>
    </el-form>

    <div class="mt-12px" style="display: flex; justify-content: flex-end; gap: 8px">
      <el-button
        type="success"
        :loading="submitting"
        :disabled="detail?.frozen || !platformCode"
        @click="submit('APPROVE')"
      >
        通 过
      </el-button>
      <el-button
        type="danger"
        :loading="submitting"
        :disabled="!platformCode"
        @click="submit('RETURN')"
      >
        驳 回
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { dateFormatter } from '@/utils/formatTime'
import {
  getLaunchTask,
  completeLaunchTask,
  type LaunchTaskDetailRespVO,
  type PlatformReviewItemVO
} from '@/api/flymoo/launchTask'
import { getDecisionLabel } from '../constants'

defineOptions({ name: 'FlymooPlatformLaunchPanel' })

const props = defineProps<{ taskId: string }>()
const emit = defineEmits<{ (e: 'success'): void }>()

const message = useMessage()

const loading = ref(false)
const submitting = ref(false)
const detail = ref<LaunchTaskDetailRespVO>()
const platformCode = ref('')
const comment = ref('')
const returnToStylingPlan = ref(false)

const platforms = computed<PlatformReviewItemVO[]>(() => detail.value?.platforms ?? [])
const branchLabel = computed(() =>
  detail.value?.branchType === 'MANUAL_PAGE_BRANCH' ? '手动页面支线' : '主线'
)
const approvedCount = computed(
  () => platforms.value.filter((item) => item.decision === 'APPROVE').length
)

const load = async () => {
  if (!props.taskId) return
  loading.value = true
  try {
    detail.value = await getLaunchTask(props.taskId)
    comment.value = ''
    returnToStylingPlan.value = false
    // 默认选中首个待办平台；全部已决时选首行（整改重做可覆盖决定）
    platformCode.value =
      platforms.value.find((item) => !item.decision)?.platformCode ??
      platforms.value[0]?.platformCode ??
      ''
  } finally {
    loading.value = false
  }
}

const submit = async (decision: 'APPROVE' | 'RETURN') => {
  if (!detail.value) return
  if (!platformCode.value) {
    message.warning('请选择办理平台')
    return
  }
  if (decision === 'RETURN' && !comment.value.trim()) {
    message.warning('驳回时请填写审核意见')
    return
  }
  submitting.value = true
  try {
    await completeLaunchTask({
      taskId: detail.value.taskId,
      decision,
      comment: comment.value,
      platformDecision: {
        platformCode: platformCode.value,
        decision,
        returnToStylingPlan: decision === 'RETURN' ? returnToStylingPlan.value : false
      }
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