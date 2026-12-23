<template>
  <Dialog
    :model-value="modelValue"
    title="AI 辅助扩写提示词"
    width="760"
    append-to-body
    @update:model-value="emit('update:modelValue', $event)"
  >
    <el-alert
      type="info"
      :closable="false"
      show-icon
      class="mb-12px"
      title="扩写结果仅作为建议展示"
      description="请核对并在建议输入框中编辑后点击“采用到提示词”；系统不会自动覆盖当前已编辑的提示词，也不会自动提交生成任务。"
    />
    <el-form label-width="100px">
      <el-form-item label="中文需求" required>
        <el-input
          v-model="requirement"
          type="textarea"
          :rows="3"
          maxlength="2000"
          show-word-limit
          placeholder="例如：海边白色棉麻连衣裙，自然侧逆光，全身照"
        />
      </el-form-item>
      <el-form-item label="视觉需求补充">
        <el-input
          v-model="visualRequirement"
          type="textarea"
          :rows="2"
          maxlength="4000"
          placeholder="选填：视觉需求单字段或补充说明"
        />
      </el-form-item>
      <el-form-item label="当前提示词">
        <el-input
          :model-value="originalPrompt"
          type="textarea"
          :rows="2"
          disabled
          placeholder="当前未填写手填提示词（失败时将以中文需求原文兜底）"
        />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          :loading="loading"
          :disabled="!requirement.trim()"
          @click="handleAssist"
        >
          <Icon icon="ep:magic-stick" class="mr-5px" />{{ result ? '重新扩写' : '开始扩写' }}
        </el-button>
      </el-form-item>
    </el-form>

    <div v-if="result">
      <el-alert
        v-if="result.degraded"
        type="warning"
        :closable="false"
        show-icon
        class="mb-10px"
        :title="result.message || 'AI 辅助扩写暂不可用，已回退原始提示词'"
      />
      <el-descriptions v-else :column="2" border size="small" class="mb-12px">
        <el-descriptions-item label="主体">{{ result.subject || '-' }}</el-descriptions-item>
        <el-descriptions-item label="颜色">{{ result.color || '-' }}</el-descriptions-item>
        <el-descriptions-item label="面料">{{ result.fabric || '-' }}</el-descriptions-item>
        <el-descriptions-item label="场景">{{ result.scene || '-' }}</el-descriptions-item>
        <el-descriptions-item label="光线">{{ result.light || '-' }}</el-descriptions-item>
        <el-descriptions-item label="构图">{{ result.composition || '-' }}</el-descriptions-item>
        <el-descriptions-item label="动作">{{ result.action || '-' }}</el-descriptions-item>
        <el-descriptions-item label="负面词">{{ result.negativePrompt || '-' }}</el-descriptions-item>
      </el-descriptions>
      <el-form label-width="100px">
        <el-form-item label="建议提示词" required>
          <el-input
            v-model="suggestionPrompt"
            type="textarea"
            :rows="4"
            maxlength="2000"
            show-word-limit
            placeholder="可继续编辑建议提示词，确认后再采用"
          />
        </el-form-item>
        <el-form-item v-if="suggestionNegative" label="负面词建议">
          <span class="text-13px text-gray-600">
            {{ suggestionNegative }}（仅作参考，不随本次提示词提交）
          </span>
        </el-form-item>
      </el-form>
    </div>

    <template #footer>
      <el-button @click="emit('update:modelValue', false)">关 闭</el-button>
      <el-button type="primary" :disabled="!result || !suggestionPrompt.trim()" @click="handleApply">
        采用到提示词
      </el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import * as PromptApi from '@/api/flymoo/prompt'
import { generateUUID } from '@/utils'

defineOptions({ name: 'FlymooPromptAssistDialog' })

const props = withDefaults(
  defineProps<{
    modelValue: boolean
    originalPrompt?: string
  }>(),
  { originalPrompt: '' }
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  apply: [prompt: string]
}>()

const message = useMessage()

const requirement = ref('')
const visualRequirement = ref('')
const loading = ref(false)
const result = ref<PromptApi.PromptAssistRespVO>()
const suggestionPrompt = ref('')
const suggestionNegative = ref('')
let requestId = ''

watch(
  () => props.modelValue,
  (visible) => {
    if (!visible) return
    requestId = generateUUID()
    result.value = undefined
    suggestionPrompt.value = ''
    suggestionNegative.value = ''
  }
)

const handleAssist = async () => {
  if (!requirement.value.trim()) {
    message.warning('请填写中文需求')
    return
  }
  loading.value = true
  try {
    const data = await PromptApi.assistPrompt({
      requestId,
      requirement: requirement.value.trim(),
      visualRequirement: visualRequirement.value.trim() || undefined,
      originalPrompt: props.originalPrompt?.trim() || undefined
    })
    result.value = data
    suggestionPrompt.value = data.prompt || data.rawRequirement || ''
    suggestionNegative.value = data.negativePrompt || ''
    if (data.degraded) {
      message.warning(data.message || 'AI 辅助扩写暂不可用，已回退原始提示词')
    }
  } finally {
    loading.value = false
  }
}

const handleApply = () => {
  const prompt = suggestionPrompt.value.trim()
  if (!prompt) {
    message.warning('建议提示词不能为空')
    return
  }
  emit('apply', prompt)
  emit('update:modelValue', false)
}
</script>
