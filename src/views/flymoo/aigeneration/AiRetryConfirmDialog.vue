<template>
  <Dialog
    :model-value="modelValue"
    :title="mode === 'unknown' ? '确认重试结果未知任务' : '确认重跑已成功条目'"
    width="520"
    append-to-body
    @update:model-value="emit('update:modelValue', $event)"
  >
    <template v-if="mode === 'unknown'">
      <el-alert
        type="warning"
        :closable="false"
        show-icon
        class="mb-12px"
        title="付费调用结果未知，可能已产生费用"
        description="系统不会自动重试该任务。继续重试将重新发起付费调用，可能导致重复计费，请确认已知晓并填写确认原因。"
      />
      <el-form label-width="90px">
        <el-form-item label="确认原因" required>
          <el-input
            v-model="reason"
            type="textarea"
            :rows="3"
            maxlength="500"
            show-word-limit
            placeholder="必填，例如：已核对账本未产生扣费，确认人工重跑"
          />
        </el-form-item>
        <el-form-item>
          <el-checkbox v-model="confirmed">
            我已知晓该任务结果未知，重试可能产生重复计费
          </el-checkbox>
        </el-form-item>
      </el-form>
    </template>
    <template v-else>
      <el-alert
        type="warning"
        :closable="false"
        show-icon
        title="该条目已生成成功，重跑将覆盖其既有产出"
        description="仅重新生成该条目对应的任务，计划内其他条目不会重复调用。"
      />
    </template>
    <template #footer>
      <el-button @click="emit('update:modelValue', false)">取 消</el-button>
      <el-button
        type="primary"
        :loading="loading"
        :disabled="mode === 'unknown' && (!confirmed || !reason.trim())"
        @click="handleConfirm"
      >
        {{ mode === 'unknown' ? '确认重试' : '确认覆盖并重跑' }}
      </el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
defineOptions({ name: 'FlymooAiRetryConfirm' })

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    mode?: 'unknown' | 'overwrite'
    loading?: boolean
  }>(),
  { mode: 'unknown', loading: false }
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  confirm: [
    payload: {
      confirmedUnknownBilling?: boolean
      confirmReason?: string
      confirmedOverwrite?: boolean
    }
  ]
}>()

const reason = ref('')
const confirmed = ref(false)
const message = useMessage()

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      reason.value = ''
      confirmed.value = false
    }
  }
)

const handleConfirm = () => {
  if (props.mode === 'unknown') {
    if (!confirmed.value) {
      message.warning('请先勾选确认已知晓重复计费风险')
      return
    }
    if (!reason.value.trim()) {
      message.warning('请填写确认原因')
      return
    }
    emit('confirm', {
      confirmedUnknownBilling: true,
      confirmReason: reason.value.trim()
    })
    return
  }
  emit('confirm', { confirmedOverwrite: true })
}
</script>
