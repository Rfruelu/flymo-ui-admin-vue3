<template>
  <div>
    <div class="mb-10px flex items-center justify-between">
      <span class="text-13px text-gray-500"
        >确认后同步到当前静物拍摄任务，未保留的款式将被移除</span
      >
      <div>
        <el-button size="small" :disabled="saving" @click="resetRows">重 置</el-button>
        <el-button size="small" type="primary" :disabled="saving" @click="addRow">
          新增款式
        </el-button>
        <el-button
          size="small"
          type="primary"
          v-hasPermi="['flymoo:launch-style:confirm']"
          :loading="saving"
          @click="confirm"
        >
          确认款式
        </el-button>
      </div>
    </div>
    <el-table :data="rows" size="small">
      <el-table-column label="款号" align="center" min-width="140">
        <template #default="{ row }">
          <el-input v-model="row.styleNo" :disabled="saving" placeholder="款号" />
        </template>
      </el-table-column>
      <el-table-column label="款式名" align="center" min-width="140">
        <template #default="{ row }">
          <el-input v-model="row.styleName" :disabled="saving" placeholder="款式名" />
        </template>
      </el-table-column>
      <el-table-column label="颜色" align="center" min-width="120">
        <template #default="{ row }">
          <el-input v-model="row.color" :disabled="saving" placeholder="颜色" />
        </template>
      </el-table-column>
      <el-table-column label="排序" align="center" width="110">
        <template #default="{ row }">
          <el-input-number v-model="row.sort" :min="0" :controls="false" :disabled="saving" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="80">
        <template #default="{ $index }">
          <el-button link type="danger" :disabled="saving" @click="removeRow($index)">
            移除
          </el-button>
        </template>
      </el-table-column>
      <template #empty>暂无款式，请新增后确认</template>
    </el-table>
  </div>
</template>

<script setup lang="ts">
import type { StyleConfirmItemVO, StyleRespVO } from '@/api/flymoo/launchStyle'
import { confirmLaunchStyle } from '@/api/flymoo/launchStyle'

const props = defineProps<{
  processId: number
  taskId: string
  styles: StyleRespVO[]
}>()
const emit = defineEmits<{ confirmed: [styles: StyleRespVO[]] }>()
const message = useMessage()

const saving = ref(false)
const rows = ref<StyleConfirmItemVO[]>([])

const toRows = (styles: StyleRespVO[]): StyleConfirmItemVO[] =>
  styles.map(({ styleNo, styleName, color, sort }) => ({ styleNo, styleName, color, sort }))

const resetRows = () => {
  rows.value = toRows(props.styles)
}

const addRow = () => {
  rows.value.push({ styleNo: '', styleName: '', color: '', sort: rows.value.length + 1 })
}

const removeRow = (index: number) => {
  rows.value.splice(index, 1)
}

const confirm = async () => {
  if (!rows.value.length) {
    message.warning('请至少保留一款款式')
    return
  }
  const naturalKeys = new Set<string>()
  for (const row of rows.value) {
    const styleNo = row.styleNo.trim()
    if (!styleNo) {
      message.warning('款号不能为空')
      return
    }
    const key = `${styleNo}\u0000${row.color.trim()}`
    if (naturalKeys.has(key)) {
      message.warning('同一流程内款号和颜色不能重复')
      return
    }
    naturalKeys.add(key)
    row.styleNo = styleNo
    row.styleName = row.styleName?.trim() ?? ''
    row.color = row.color?.trim() ?? ''
  }
  saving.value = true
  try {
    const styles = await confirmLaunchStyle({
      processId: props.processId,
      taskId: props.taskId,
      styles: rows.value
    })
    emit('confirmed', styles)
    message.success('款式确认成功')
  } finally {
    saving.value = false
  }
}

watch(() => props.styles, resetRows, { immediate: true })
</script>
