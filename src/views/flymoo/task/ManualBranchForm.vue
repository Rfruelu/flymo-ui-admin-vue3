<template>
  <Dialog v-model="dialogVisible" title="发起手动页面支线" width="900">
    <el-alert
      class="mb-12px"
      type="info"
      :closable="false"
      show-icon
      title="支线只启动一次，与主线并行推进，不影响主线当前节点"
      description="配置支线页面制作/审核/上新办理人后触发。重复触发将被后端拒绝（支线已启动）。"
    />
    <el-form v-loading="formLoading" label-width="150px">
      <el-form-item label="支线节点办理人" required>
        <div class="w-1/1">
          <div v-for="row in assigneeRows" :key="row.key" class="mb-8px flex items-center">
            <span class="!w-260px">{{ row.label }}</span>
            <el-select
              v-model="row.value"
              filterable
              placeholder="选择办理人"
              class="!w-220px ml-8px"
            >
              <el-option
                v-for="user in userOptions"
                :key="user.id"
                :label="user.nickname"
                :value="String(user.id)"
              />
            </el-select>
          </div>
        </div>
      </el-form-item>

      <el-form-item label="支线页面审核人" required>
        <el-select
          v-model="reviewerIds"
          multiple
          filterable
          placeholder="请选择支线页面审核人（并行会签）"
          class="!w-1/1"
        >
          <el-option
            v-for="user in userOptions"
            :key="user.id"
            :label="user.nickname"
            :value="user.id"
          />
        </el-select>
      </el-form-item>

      <el-form-item label="支线上新平台" required>
        <div class="w-1/1">
          <div v-for="(row, index) in launchTargetRows" :key="index" class="mb-8px flex items-center">
            <el-input v-model="row.platformCode" placeholder="平台编码" class="!w-160px" />
            <el-select
              v-model="row.assignee"
              filterable
              placeholder="负责人"
              class="!w-180px ml-8px"
            >
              <el-option
                v-for="user in userOptions"
                :key="user.id"
                :label="user.nickname"
                :value="user.id"
              />
            </el-select>
            <el-date-picker
              v-model="row.deadline"
              type="datetime"
              value-format="x"
              placeholder="截止时间"
              class="!w-220px ml-8px"
            />
            <el-button link type="danger" class="ml-8px" @click="launchTargetRows.splice(index, 1)">
              <Icon icon="ep:delete" />
            </el-button>
          </div>
          <el-button type="primary" plain @click="addLaunchTargetRow">
            <Icon icon="ep:plus" class="mr-5px" />添加平台
          </el-button>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" :loading="formLoading" type="primary" @click="submitForm">
        触发支线
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { getSimpleUserList, type UserVO } from '@/api/system/user'
import {
  triggerManualBranch,
  type LaunchTargetVO,
  type TriggerManualBranchReqVO
} from '@/api/flymoo/launchProcess'

defineOptions({ name: 'FlymooManualBranchForm' })

const message = useMessage()

interface AssigneeRow {
  key: string
  label: string
  value: string
}
interface LaunchTargetRow {
  platformCode: string
  assignee: number | undefined
  deadline: number | undefined
}

const dialogVisible = ref(false)
const formLoading = ref(false)
const userOptions = ref<UserVO[]>([])
const processId = ref<number>()
const taskId = ref('')
const reviewerIds = ref<number[]>([])
const assigneeRows = ref<AssigneeRow[]>([])
const launchTargetRows = ref<LaunchTargetRow[]>([])

const addLaunchTargetRow = () =>
  launchTargetRows.value.push({ platformCode: '', assignee: undefined, deadline: undefined })

const resetForm = () => {
  reviewerIds.value = []
  assigneeRows.value = [
    { key: 'manualPageProductionAssignAssignee', label: '支线页面制作分发', value: '' },
    { key: 'manualPageProductionAssignee', label: '支线页面制作', value: '' },
    { key: 'manualPageLaunchAssignAssignee', label: '支线页面上新分发', value: '' }
  ]
  launchTargetRows.value = [{ platformCode: '', assignee: undefined, deadline: undefined }]
}

const open = async (id: number, currentTaskId: string) => {
  dialogVisible.value = true
  processId.value = id
  taskId.value = currentTaskId
  resetForm()
  userOptions.value = await getSimpleUserList()
}
defineExpose({ open })

const emit = defineEmits(['success'])
const submitForm = async () => {
  const manualPageAssignees: Record<string, string> = {}
  for (const row of assigneeRows.value) {
    if (!row.value) {
      message.warning(`请选择「${row.label}」的办理人`)
      return
    }
    manualPageAssignees[row.key] = row.value
  }
  if (reviewerIds.value.length === 0) {
    message.warning('请至少选择一名支线页面审核人')
    return
  }
  if (launchTargetRows.value.length === 0) {
    message.warning('请至少添加一个支线上新平台')
    return
  }
  const manualLaunchTargets: LaunchTargetVO[] = []
  for (const row of launchTargetRows.value) {
    if (!row.platformCode || row.assignee == null || row.deadline == null) {
      message.warning('请完善支线上新平台的编码、负责人与截止时间')
      return
    }
    manualLaunchTargets.push({
      platformCode: row.platformCode,
      assignee: row.assignee,
      deadline: row.deadline
    })
  }
  formLoading.value = true
  try {
    const data: TriggerManualBranchReqVO = {
      id: processId.value!,
      taskId: taskId.value,
      manualPageAssignees,
      manualPageReviewerIds: reviewerIds.value,
      manualLaunchTargets
    }
    await triggerManualBranch(data)
    message.success('手动页面支线已触发')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}
</script>