<template>
  <el-select
    v-model="selectedId"
    class="w-full"
    :placeholder="placeholder"
    :disabled="disabled"
    :loading="loading"
    filterable
    clearable
    @change="handleChange"
  >
    <el-option-group v-for="group in groups" :key="group.label" :label="group.label">
      <el-option
        v-for="item in group.prompts"
        :key="item.id"
        :label="item.name"
        :value="item.id!"
      />
    </el-option-group>
  </el-select>
</template>
<script lang="ts" setup>
import { CommonStatusEnum } from '@/utils/constants'
import { getPromptPage, PromptVO } from '@/api/flymoo/prompt'
import { getPromptCategoryList, PromptCategoryVO } from '@/api/flymoo/promptCategory'

defineOptions({ name: 'FlymooPromptSelector' })

const props = withDefaults(
  defineProps<{
    modelValue?: string
    promptId?: number
    placeholder?: string
    disabled?: boolean
  }>(),
  {
    modelValue: '',
    placeholder: '请选择提示词',
    disabled: false
  }
)

const emit = defineEmits<{
  'update:modelValue': [content: string]
  'update:promptId': [id: number | undefined]
  change: [prompt: PromptVO | undefined]
}>()

const selectedId = ref<number | undefined>()
const loading = ref(false)
const categoryList = ref<PromptCategoryVO[]>([])
const promptList = ref<PromptVO[]>([])

const groups = computed(() => {
  const result: { label: string; prompts: PromptVO[] }[] = []
  for (const category of categoryList.value) {
    const prompts = promptList.value.filter((item) => item.categoryId === category.id)
    if (prompts.length > 0) {
      result.push({ label: category.name, prompts })
    }
  }
  const categoryIds = new Set(categoryList.value.map((item) => item.id))
  const orphans = promptList.value.filter((item) => !categoryIds.has(item.categoryId))
  if (orphans.length > 0) {
    result.push({ label: '未分类', prompts: orphans })
  }
  return result
})

const fetchEnabledPrompts = async () => {
  const pageSize = 200
  const first = await getPromptPage({ pageNo: 1, pageSize, status: CommonStatusEnum.ENABLE })
  const rows = [...(first.list ?? [])]
  let pageNo = 1
  while (rows.length < first.total && pageNo < 10) {
    pageNo++
    const next = await getPromptPage({ pageNo, pageSize, status: CommonStatusEnum.ENABLE })
    const list = next.list ?? []
    if (list.length === 0) break
    rows.push(...list)
  }
  // 兜底过滤：防止后端未实现 status 过滤时把禁用项带进选择器
  return rows.filter(
    (item) => item.status === undefined || item.status === CommonStatusEnum.ENABLE
  )
}

const loadData = async () => {
  loading.value = true
  try {
    const [categories, prompts] = await Promise.all([getPromptCategoryList(), fetchEnabledPrompts()])
    categoryList.value = categories
    promptList.value = prompts
    if (props.promptId !== undefined && prompts.some((item) => item.id === props.promptId)) {
      selectedId.value = props.promptId
    }
  } finally {
    loading.value = false
  }
}

const handleChange = (id?: number) => {
  const prompt = promptList.value.find((item) => item.id === id)
  emit('update:promptId', id)
  emit('update:modelValue', prompt?.userPrompt ?? '')
  emit('change', prompt)
}

watch(
  () => props.promptId,
  (id) => {
    if (id === selectedId.value) return
    selectedId.value = id
    const prompt = promptList.value.find((item) => item.id === id)
    emit('update:modelValue', prompt?.userPrompt ?? '')
  }
)

// 外部手改内容后与所选提示词不一致时，取消选中态
watch(
  () => props.modelValue,
  (content) => {
    const selected = promptList.value.find((item) => item.id === selectedId.value)
    if (selected && content !== (selected.userPrompt ?? '')) {
      selectedId.value = undefined
      emit('update:promptId', undefined)
    }
  }
)

onMounted(loadData)
</script>