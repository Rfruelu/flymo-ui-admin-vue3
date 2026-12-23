<template>
  <el-drawer
    v-model="visible"
    title="生成调用快照"
    size="680px"
    destroy-on-close
    append-to-body
  >
    <div v-loading="loading">
      <div class="mb-10px flex items-center justify-between">
        <span class="text-13px text-gray-500">
          任务 #{{ taskId }} · 共 {{ calls.length }} 次调用
        </span>
        <el-button size="small" @click="loadCalls">
          <Icon icon="ep:refresh" class="mr-5px" />刷 新
        </el-button>
      </div>
      <el-empty v-if="!loading && calls.length === 0" description="暂无调用记录" :image-size="60" />
      <div v-for="call in calls" :key="call.id" class="mb-12px rounded-4px border border-gray-200 p-12px">
        <div class="mb-8px flex flex-wrap items-center gap-8px">
          <el-tag :type="callStatusTag(call.status)">
            {{ callStatusLabel(call.status) }}
          </el-tag>
          <span class="text-13px text-gray-600">
            {{ call.callType || '调用' }} · 第 {{ call.attemptNo ?? 1 }} 次
          </span>
          <span class="text-12px text-gray-400">调用 #{{ call.id }}</span>
          <span class="text-12px text-gray-400">{{ formatDate(call.createTime) }}</span>
        </div>
        <div class="mb-8px grid grid-cols-2 gap-x-12px gap-y-4px text-12px">
          <div><span class="text-gray-400">平台/模型：</span>{{ call.providerPlatform || '-' }} / {{ call.providerModel || '-' }}</div>
          <div><span class="text-gray-400">外部任务 ID：</span>{{ call.externalTaskId || '-' }}</div>
          <div><span class="text-gray-400">计划/条目：</span>{{ call.planId || '-' }} / {{ call.planItemId || '-' }}</div>
          <div><span class="text-gray-400">幂等键：</span>{{ call.idempotencyKey || '-' }}</div>
          <div class="col-span-2"><span class="text-gray-400">请求指纹：</span>{{ call.requestFingerprint || '-' }}</div>
          <div v-if="call.sourceUrl" class="col-span-2"><span class="text-gray-400">超分源图：</span>{{ call.sourceUrl }}</div>
        </div>
        <el-alert
          v-if="call.errorMsg"
          type="error"
          :closable="false"
          show-icon
          :title="call.errorMsg"
          class="mb-8px"
        />
        <div v-if="call.resultUrls?.length" class="mb-8px">
          <div class="mb-4px text-12px text-gray-400">结果 URL</div>
          <div class="flex flex-wrap gap-4px">
            <el-tag v-for="url in call.resultUrls" :key="url" size="small" type="success">
              {{ url }}
            </el-tag>
          </div>
        </div>
        <el-collapse>
          <el-collapse-item v-if="call.requestSnapshot" title="请求快照" name="request">
            <pre class="snapshot-pre">{{ prettyJson(call.requestSnapshot) }}</pre>
          </el-collapse-item>
          <el-collapse-item v-if="call.responseSnapshot" title="响应快照" name="response">
            <pre class="snapshot-pre">{{ prettyJson(call.responseSnapshot) }}</pre>
          </el-collapse-item>
          <el-collapse-item v-if="call.outputSnapshot" title="输出快照" name="output">
            <pre class="snapshot-pre">{{ prettyJson(call.outputSnapshot) }}</pre>
          </el-collapse-item>
        </el-collapse>
      </div>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import * as AiGenerationApi from '@/api/flymoo/aiGeneration'
import { formatDate } from '@/utils/formatTime'

defineOptions({ name: 'FlymooAiGenerationCallDrawer' })

const props = defineProps<{
  modelValue: boolean
  taskId: number
}>()

const emit = defineEmits<{ 'update:modelValue': [value: boolean] }>()

const visible = computed({
  get: () => props.modelValue,
  set: (value: boolean) => emit('update:modelValue', value)
})

const loading = ref(false)
const calls = ref<AiGenerationApi.AiGenerationCallVO[]>([])

const callStatusLabel = (status?: string) => {
  if (status === 'STARTED') return '进行中'
  if (status === 'SUCCEEDED') return '已成功'
  if (status === 'FAILED') return '已失败'
  if (status === 'OUTCOME_UNKNOWN') return '结果未知'
  return status || '未知'
}

const callStatusTag = (status?: string): 'success' | 'danger' | 'info' => {
  if (status === 'SUCCEEDED') return 'success'
  if (status === 'FAILED' || status === 'OUTCOME_UNKNOWN') return 'danger'
  return 'info'
}

const prettyJson = (text?: string) => {
  if (!text) return ''
  try {
    return JSON.stringify(JSON.parse(text), null, 2)
  } catch {
    return text
  }
}

const loadCalls = async () => {
  if (!props.taskId) {
    calls.value = []
    return
  }
  loading.value = true
  try {
    calls.value = await AiGenerationApi.getTaskCalls(props.taskId)
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.modelValue, props.taskId] as const,
  ([isVisible]) => {
    if (isVisible) loadCalls()
  },
  { immediate: true }
)
</script>

<style scoped>
.snapshot-pre {
  max-height: 320px;
  overflow: auto;
  margin: 0;
  padding: 8px;
  border-radius: 4px;
  background: #f5f7fa;
  font-size: 12px;
  line-height: 1.5;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
