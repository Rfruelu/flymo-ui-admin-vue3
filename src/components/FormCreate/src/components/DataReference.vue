<!-- 数据引用组件：按「流程 + 来源节点 + 款式 + 输出编码」解析上游输出并渲染 -->
<template>
  <div v-loading="loading" class="data-reference">
    <div class="data-reference-toolbar">
      <el-button
        v-if="refreshMode !== 'auto'"
        size="small"
        :loading="loading"
        :disabled="!canResolve"
        @click="load"
      >
        刷新
      </el-button>
    </div>

    <el-alert v-if="errorMsg" :title="errorMsg" type="error" show-icon :closable="false" />

    <template v-else-if="isImageAssets">
      <div v-if="assets.length > 0" class="data-reference-images">
        <el-image
          v-for="(asset, index) in assets"
          :key="asset.url || index"
          class="data-reference-image"
          :src="asset.url"
          :preview-src-list="previewList"
          :initial-index="index"
          :alt="asset.name || ''"
          fit="cover"
          lazy
        />
      </div>
      <el-empty v-else description="暂无引用图片" />
    </template>

    <pre v-else-if="rawContent" class="data-reference-raw">{{ rawContent }}</pre>

    <el-empty v-else :description="canResolve ? '暂无引用数据' : '请配置流程 ID、来源节点与输出编码'" />
  </div>
</template>

<script lang="ts" setup>
import { computed, onMounted, ref, watch } from 'vue'
import { resolveNodeOutput } from '@/api/flymoo/launchNodeOutput'
import type { ImageAssetVO } from '@/api/flymoo/launchNodeOutput'

defineOptions({ name: 'DataReference' })

interface Props {
  modelValue?: any
  processId?: number | string
  sourceNodeCode?: string
  outputCode?: string
  styleScope?: string
  styleId?: number
  refreshMode?: 'manual' | 'auto'
  expectedDataType?: string
  formCreateInject?: any
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: undefined,
  processId: undefined,
  sourceNodeCode: '',
  outputCode: '',
  styleScope: 'ALL',
  styleId: undefined,
  refreshMode: 'manual',
  expectedDataType: 'ImageAsset[]'
})

const emit = defineEmits<{
  (e: 'update:modelValue', value: any): void
}>()

const loading = ref(false)
const errorMsg = ref('')
const dataType = ref('')
const content = ref<any>(null)

const assets = computed<ImageAssetVO[]>(() =>
  Array.isArray(content.value) ? (content.value as ImageAssetVO[]) : []
)
const isImageAssets = computed(
  () => dataType.value === 'ImageAsset[]' && Array.isArray(content.value)
)
const previewList = computed(() => assets.value.map((asset) => asset.url).filter((url) => !!url))
const rawContent = computed(() =>
  content.value === null || content.value === undefined ? '' : JSON.stringify(content.value, null, 2)
)
const resolvedProcessId = computed(() => {
  const value = props.processId
  return value === undefined || value === null || value === '' ? undefined : Number(value)
})
const canResolve = computed(
  () =>
    resolvedProcessId.value !== undefined &&
    !Number.isNaN(resolvedProcessId.value) &&
    !!props.sourceNodeCode &&
    !!props.outputCode
)

async function load(): Promise<void> {
  if (!canResolve.value) {
    errorMsg.value = '请配置流程 ID、来源节点与输出编码'
    return
  }
  loading.value = true
  errorMsg.value = ''
  try {
    const resp = await resolveNodeOutput({
      processId: resolvedProcessId.value as number,
      sourceNodeCode: props.sourceNodeCode,
      outputCode: props.outputCode,
      styleScope: props.styleScope,
      styleId: props.styleId,
      expectedDataType: props.expectedDataType
    })
    dataType.value = resp.dataType
    content.value = resp.content
    emit('update:modelValue', resp.content)
  } catch {
    // 后端错误码（NODE_OUTPUT_NOT_EXISTS / OUTPUT_TYPE_MISMATCH）的原文由全局拦截器提示
    dataType.value = ''
    content.value = null
    errorMsg.value = '数据引用解析失败：输出不存在或声明类型不匹配'
    emit('update:modelValue', undefined)
  } finally {
    loading.value = false
  }
}

watch(
  () => [
    props.processId,
    props.sourceNodeCode,
    props.outputCode,
    props.styleScope,
    props.styleId
  ],
  () => {
    if (props.refreshMode === 'auto') {
      load()
    }
  }
)

onMounted(() => {
  if (canResolve.value) {
    load()
  }
})
</script>

<style scoped>
.data-reference {
  width: 100%;
}

.data-reference-toolbar {
  display: flex;
  margin-bottom: 8px;
  justify-content: flex-end;
}

.data-reference-images {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.data-reference-image {
  width: 120px;
  height: 120px;
  border: 1px solid #dcdfe6;
  border-radius: 8px;
}

.data-reference-raw {
  max-height: 240px;
  padding: 8px;
  overflow: auto;
  font-size: 12px;
  background-color: #fafafa;
  border: 1px dashed #dcdfe6;
  border-radius: 4px;
}
</style>