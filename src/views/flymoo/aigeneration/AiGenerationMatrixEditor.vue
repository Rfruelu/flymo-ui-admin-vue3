<template>
  <div class="w-full">
    <div class="flex items-center gap-10px">
      <el-switch v-model="enabled" @change="handleEnabledChange" />
      <span class="text-12px text-gray-400">
        开启后按维度笛卡尔积展开计划条目（颜色 × 场景 × 模特 × 构图 × 比例），每个组合生成独立任务
      </span>
    </div>

    <template v-if="enabled">
      <div
        v-for="(dim, dimIndex) in dimensions"
        :key="dimIndex"
        class="mt-10px rounded-4px border border-solid border-gray-200 p-10px"
      >
        <div class="flex flex-wrap items-center gap-8px">
          <el-select
            v-model="dim.dimension"
            filterable
            allow-create
            default-first-option
            placeholder="维度编码"
            class="!w-140px"
            @change="handleDimensionChange(dim)"
          >
            <el-option
              v-for="preset in presets"
              :key="preset.value"
              :label="preset.label"
              :value="preset.value"
            />
          </el-select>
          <el-input
            v-model="dim.label"
            placeholder="维度展示名（可选）"
            class="!w-160px"
            @input="emitMatrix"
          />
          <div class="flex-1 text-12px text-gray-400">
            {{ countDimValues(dim) }} 个有效取值
          </div>
          <el-button
            link
            type="danger"
            :disabled="dimensions.length <= 1"
            @click="removeDimension(dimIndex)"
          >
            删除维度
          </el-button>
        </div>

        <el-table :data="dim.values" size="small" class="mt-8px">
          <el-table-column label="取值编码" min-width="120">
            <template #default="{ row }">
              <el-input v-model="row.value" placeholder="如 red" @input="emitMatrix" />
            </template>
          </el-table-column>
          <el-table-column label="展示名" min-width="110">
            <template #default="{ row }">
              <el-input v-model="row.label" placeholder="如 红色" @input="emitMatrix" />
            </template>
          </el-table-column>
          <el-table-column label="提示词片段" min-width="180">
            <template #default="{ row }">
              <el-input
                v-model="row.prompt"
                placeholder="追加到提示词（可选）"
                @input="emitMatrix"
              />
            </template>
          </el-table-column>
          <el-table-column v-if="ratioOptions?.length" label="比例覆盖" width="130">
            <template #default="{ row }">
              <el-select
                v-model="row.params!.ratio"
                clearable
                placeholder="继承基础"
                class="!w-full"
                @change="emitMatrix"
              >
                <el-option v-for="ratio in ratioOptions" :key="ratio" :label="ratio" :value="ratio" />
              </el-select>
            </template>
          </el-table-column>
          <el-table-column label="" width="70">
            <template #default="{ $index }">
              <el-button
                link
                type="danger"
                :disabled="dim.values.length <= 1"
                @click="removeValue(dim, $index)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <el-button size="small" class="mt-6px" @click="addValue(dim)">+ 添加取值</el-button>
      </div>

      <div class="mt-8px flex flex-wrap items-center gap-10px">
        <el-button size="small" @click="addDimension">+ 添加维度</el-button>
        <span class="text-12px" :class="expandedCount > 0 ? 'text-gray-500' : 'text-red-500'">
          预计展开 {{ expandedCount }} 个条目（{{ thresholdHint }}）
        </span>
      </div>
      <div v-if="errorText" class="mt-4px text-12px text-red-500">{{ errorText }}</div>
    </template>
  </div>
</template>

<script setup lang="ts">
import type {
  AiGenerationPlanMatrixDimensionVO,
  AiGenerationPlanMatrixVO,
  AiGenerationPlanMatrixValueVO
} from '@/api/flymoo/aiGeneration'
import {
  AI_GEN_MATRIX_DIMENSION_PRESETS,
  getAiGenMatrixDimensionLabel
} from './constants'

defineOptions({ name: 'FlymooAiGenerationMatrixEditor' })

const props = withDefaults(
  defineProps<{
    modelValue?: AiGenerationPlanMatrixVO
    ratioOptions?: readonly string[]
    threshold?: number
  }>(),
  { ratioOptions: () => [], threshold: 8 }
)

const emit = defineEmits<{
  'update:modelValue': [value: AiGenerationPlanMatrixVO | undefined]
}>()

interface ValueRow {
  value: string
  label?: string
  prompt?: string
  params: { ratio?: string }
}

interface DimensionRow {
  dimension: string
  label?: string
  values: ValueRow[]
}

const presets = AI_GEN_MATRIX_DIMENSION_PRESETS

const cloneValue = (value?: AiGenerationPlanMatrixValueVO): ValueRow => ({
  value: value?.value ?? '',
  label: value?.label ?? '',
  prompt: value?.prompt ?? '',
  params: { ratio: value?.params?.ratio ?? undefined }
})

const cloneDimension = (dim: AiGenerationPlanMatrixDimensionVO): DimensionRow => ({
  dimension: dim.dimension ?? '',
  label: dim.label ?? '',
  values:
    dim.values && dim.values.length > 0
      ? dim.values.map(cloneValue)
      : [cloneValue()]
})

const newDimension = (): DimensionRow => ({
  dimension: 'color',
  label: getAiGenMatrixDimensionLabel('color'),
  values: [cloneValue()]
})

const enabled = ref(!!props.modelValue?.dimensions?.length)
const dimensions = ref<DimensionRow[]>(
  props.modelValue?.dimensions?.length
    ? props.modelValue.dimensions.map(cloneDimension)
    : []
)

watch(
  () => props.modelValue,
  (value) => {
    if (!value?.dimensions?.length) {
      enabled.value = false
      dimensions.value = []
    }
  }
)

const countDimValues = (dim: DimensionRow) =>
  dim.values.filter((item) => !!item.value?.trim()).length

const expandedCount = computed(() => {
  if (!enabled.value || dimensions.value.length === 0) return 0
  let count = 1
  for (const dim of dimensions.value) {
    if (!dim.dimension?.trim()) return 0
    const valueCount = countDimValues(dim)
    if (valueCount <= 0) return 0
    count *= valueCount
  }
  return count
})

const errorText = computed(() => {
  if (!enabled.value) return ''
  const dimKeys = new Set<string>()
  for (const dim of dimensions.value) {
    const key = dim.dimension?.trim()
    if (!key) return '请填写维度编码'
    if (dimKeys.has(key)) return `维度重复：${key}`
    dimKeys.add(key)
    if (countDimValues(dim) === 0) return `维度 ${key} 至少需要一个非空取值编码`
    const values = new Set<string>()
    for (const item of dim.values) {
      const value = item.value?.trim()
      if (!value) continue
      if (values.has(value)) return `维度 ${key} 的取值重复：${value}`
      values.add(value)
    }
  }
  return ''
})

const thresholdHint = computed(() =>
  expandedCount.value > props.threshold
    ? `超过审批阈值 ${props.threshold}，首次审批后需二次审批才会创建任务`
    : `审批阈值 ${props.threshold} 内，一次审批即可生成`
)

const emitMatrix = () => {
  if (!enabled.value) {
    emit('update:modelValue', undefined)
    return
  }
  emit('update:modelValue', {
    dimensions: dimensions.value.map((dim) => ({
      dimension: dim.dimension ?? '',
      label: dim.label ?? undefined,
      values: dim.values.map((item) => cloneValue(item))
    }))
  })
}

const handleEnabledChange = (value: string | number | boolean) => {
  if (value) {
    if (dimensions.value.length === 0) {
      dimensions.value = [newDimension()]
    }
    emitMatrix()
  } else {
    emit('update:modelValue', undefined)
  }
}

const handleDimensionChange = (dim: DimensionRow) => {
  const presetLabel = presets.find((item) => item.value === dim.dimension)?.label
  const isPresetLabel = presets.some((item) => item.label === dim.label?.trim())
  if (presetLabel && (!dim.label?.trim() || isPresetLabel)) {
    dim.label = presetLabel
  }
  emitMatrix()
}

const addDimension = () => {
  const used = new Set(dimensions.value.map((dim) => dim.dimension))
  const preset = presets.find((item) => !used.has(item.value))
  const dimension = preset?.value ?? `dim${dimensions.value.length + 1}`
  dimensions.value.push({
    dimension,
    label: getAiGenMatrixDimensionLabel(dimension),
    values: [cloneValue()]
  })
  emitMatrix()
}

const removeDimension = (index: number) => {
  dimensions.value.splice(index, 1)
  emitMatrix()
}

const addValue = (dim: DimensionRow) => {
  dim.values.push(cloneValue())
  emitMatrix()
}

const removeValue = (dim: DimensionRow, index: number) => {
  dim.values.splice(index, 1)
  emitMatrix()
}
</script>
