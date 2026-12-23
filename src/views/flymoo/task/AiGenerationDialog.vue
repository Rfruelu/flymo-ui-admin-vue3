<template>
  <Dialog v-model="visible" title="节点 AI 生成" width="1000" destroy-on-close>
    <div v-if="visible" class="max-h-70vh overflow-y-auto">
      <AiVideoGenerationPanel
        v-if="isVideoNode"
        :key="`video-${nodeCode}`"
        :process-id="processId"
        :node-code="nodeCode"
        :style-id="styleId"
      />
      <AiGenerationPanel
        v-else
        :key="`image-${nodeCode}`"
        :process-id="processId"
        :node-code="nodeCode"
        :style-id="styleId"
      />
      <AiGenerationHistory
        :key="`history-${nodeCode}`"
        :process-id="processId"
        :node-code="nodeCode"
      />
    </div>
    <template #footer>
      <el-button @click="visible = false">关闭</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import AiGenerationPanel from '../aigeneration/AiGenerationPanel.vue'
import AiVideoGenerationPanel from '../aigeneration/AiVideoGenerationPanel.vue'
import AiGenerationHistory from '../aigeneration/AiGenerationHistory.vue'
import { isAiGenVideoNode } from '../aigeneration/constants'

defineOptions({ name: 'FlymooTaskAiGeneration' })

const visible = ref(false)
const processId = ref(0)
const nodeCode = ref('')
const styleId = ref(0)
const isVideoNode = computed(() => isAiGenVideoNode(nodeCode.value))

const open = (context: { processId: number; nodeCode: string; styleId?: number }) => {
  processId.value = context.processId
  nodeCode.value = context.nodeCode
  styleId.value = context.styleId ?? 0
  visible.value = true
}
defineExpose({ open })
</script>
