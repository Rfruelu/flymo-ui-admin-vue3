<template>
  <ContentWrap v-if="!contextReady">
    <el-form label-width="90px" class="max-w-600px">
      <el-form-item label="业务主表 ID" required>
        <el-input-number v-model="demoForm.processId" :min="1" :controls="false" class="!w-240px" />
      </el-form-item>
      <el-form-item label="节点" required>
        <el-select v-model="demoForm.nodeCode" placeholder="请选择节点" class="!w-240px">
          <el-option
            v-for="item in NODE_CODE_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="款式 ID">
        <el-input-number v-model="demoForm.styleId" :min="0" :controls="false" class="!w-240px" />
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="enterPanel">进入面板</el-button>
      </el-form-item>
      <el-form-item>
        <el-text type="info" size="small">
          也可通过路由 query 传入 processId / nodeCode / styleId 直达面板；节点表单集成与菜单见 016 工单。
        </el-text>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <template v-else>
    <ContentWrap>
      <div class="flex flex-wrap items-center gap-10px">
        <el-tag>业务主表 #{{ context.processId }}</el-tag>
        <el-tag type="success">{{ getNodeLabel(context.nodeCode) }}</el-tag>
        <el-tag v-if="context.styleId" type="info">款式 #{{ context.styleId }}</el-tag>
        <div class="flex-1"></div>
        <el-button size="small" @click="contextReady = false">切换流程 / 节点</el-button>
      </div>
    </ContentWrap>

    <AiVideoGenerationPanel
      v-if="isVideoNode"
      ref="panelRef"
      :process-id="context.processId"
      :node-code="context.nodeCode"
      :style-id="context.styleId"
      @created="historyRef?.refresh()"
      @changed="historyRef?.refresh()"
    />
    <AiGenerationPanel
      v-else
      ref="panelRef"
      :process-id="context.processId"
      :node-code="context.nodeCode"
      :style-id="context.styleId"
      @created="historyRef?.refresh()"
      @changed="historyRef?.refresh()"
    />
    <AiGenerationHistory
      ref="historyRef"
      :process-id="context.processId"
      :node-code="context.nodeCode"
      @view="panelRef?.loadTask($event.id)"
      @changed="panelRef?.refreshIfCurrent($event)"
    />
  </template>
</template>

<script setup lang="ts">
import { NODE_CODE_OPTIONS, getNodeLabel } from '../constants'
import AiGenerationPanel from './AiGenerationPanel.vue'
import AiVideoGenerationPanel from './AiVideoGenerationPanel.vue'
import AiGenerationHistory from './AiGenerationHistory.vue'
import { isAiGenVideoNode } from './constants'

defineOptions({ name: 'FlymooAiGeneration' })

const route = useRoute()
const message = useMessage()

const contextReady = ref(false)
const context = reactive({
  processId: 0,
  nodeCode: '',
  styleId: 0
})
const demoForm = reactive({
  processId: undefined as number | undefined,
  nodeCode: 'IMAGE_GENERATION',
  styleId: 0
})

const panelRef = ref<
  InstanceType<typeof AiGenerationPanel> | InstanceType<typeof AiVideoGenerationPanel>
>()
const historyRef = ref<InstanceType<typeof AiGenerationHistory>>()

const isVideoNode = computed(() => isAiGenVideoNode(context.nodeCode))

const enterPanel = () => {
  if (!demoForm.processId) {
    message.error('请输入业务主表 ID')
    return
  }
  if (!demoForm.nodeCode) {
    message.error('请选择节点')
    return
  }
  context.processId = demoForm.processId
  context.nodeCode = demoForm.nodeCode
  context.styleId = demoForm.styleId ?? 0
  contextReady.value = true
}

onMounted(() => {
  const processId = Number(route.query.processId)
  const nodeCode = route.query.nodeCode
  if (processId > 0 && typeof nodeCode === 'string' && nodeCode) {
    demoForm.processId = processId
    demoForm.nodeCode = nodeCode
    demoForm.styleId = Number(route.query.styleId) || 0
    enterPanel()
  }
})
</script>