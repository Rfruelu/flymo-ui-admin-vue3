<template>
  <Dialog v-model="dialogVisible" title="发起静物图补拍" width="500">
    <el-alert
      class="mb-12px"
      type="warning"
      :closable="false"
      show-icon
      title="补拍将中断当前 AI 图片生成"
      description="触发后当前生成节点的进行中/排队 AI 图片任务置为已取消，流程进入静物图补拍节点；补拍完成后直接重建当前生成节点。"
    />
    <el-form v-loading="formLoading" label-width="120px">
      <el-form-item label="补拍办理人" required>
        <el-select
          v-model="reshootAssignee"
          filterable
          placeholder="请选择补拍办理人"
          class="!w-1/1"
        >
          <el-option
            v-for="user in userOptions"
            :key="user.id"
            :label="user.nickname"
            :value="String(user.id)"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" :loading="formLoading" type="primary" @click="submitForm">
        触发补拍
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { getSimpleUserList, type UserVO } from '@/api/system/user'
import { triggerReshoot, type TriggerReshootReqVO } from '@/api/flymoo/launchProcess'

defineOptions({ name: 'FlymooReshootForm' })

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const userOptions = ref<UserVO[]>([])
const processId = ref<number>()
const taskId = ref('')
const reshootAssignee = ref('')

const open = async (id: number, currentTaskId: string) => {
  dialogVisible.value = true
  processId.value = id
  taskId.value = currentTaskId
  reshootAssignee.value = ''
  userOptions.value = await getSimpleUserList()
}
defineExpose({ open })

const emit = defineEmits(['success'])
const submitForm = async () => {
  if (!reshootAssignee.value) {
    message.warning('请选择补拍办理人')
    return
  }
  formLoading.value = true
  try {
    const data: TriggerReshootReqVO = {
      id: processId.value!,
      taskId: taskId.value,
      reshootAssignee: reshootAssignee.value
    }
    await triggerReshoot(data)
    message.success('静物图补拍已触发')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}
</script>