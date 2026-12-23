<template>
  <ContentWrap>
    <el-button
      type="primary"
      plain
      @click="openForm('create')"
      v-hasPermi="['flymoo:prompt-category:create']"
    >
      <Icon icon="ep:plus" class="mr-5px" /> 新增
    </el-button>
    <el-table v-loading="loading" :data="list" class="mt-15px">
      <el-table-column label="编号" align="center" prop="id" width="100" />
      <el-table-column label="类别名称" align="center" prop="name" min-width="160" />
      <el-table-column
        label="描述"
        align="center"
        prop="description"
        min-width="240"
        show-overflow-tooltip
      />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateFormatter"
      />
      <el-table-column label="操作" align="center" width="150">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="openForm('update', scope.row)"
            v-hasPermi="['flymoo:prompt-category:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['flymoo:prompt-category:delete']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
  </ContentWrap>

  <CategoryForm ref="formRef" @success="getList" />
</template>
<script lang="ts" setup>
import { dateFormatter } from '@/utils/formatTime'
import * as PromptCategoryApi from '@/api/flymoo/promptCategory'
import CategoryForm from './CategoryForm.vue'

defineOptions({ name: 'FlymooPromptCategory' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<PromptCategoryApi.PromptCategoryVO[]>([])

const getList = async () => {
  loading.value = true
  try {
    list.value = await PromptCategoryApi.getPromptCategoryList()
  } finally {
    loading.value = false
  }
}

const formRef = ref()
const openForm = (type: string, row?: PromptCategoryApi.PromptCategoryVO) => {
  formRef.value.open(type, row)
}

// 类别被提示词引用时，后端返回 PROMPT_CATEGORY_HAS_PROMPT，由 axios 拦截器统一弹出错误
const handleDelete = async (id: number) => {
  try {
    await message.delConfirm()
    await PromptCategoryApi.deletePromptCategory(id)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

onMounted(getList)
</script>