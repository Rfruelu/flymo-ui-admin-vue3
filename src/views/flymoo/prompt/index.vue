<template>
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="类别" prop="categoryId">
        <el-select
          v-model="queryParams.categoryId"
          placeholder="请选择类别"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="item in categoryList"
            :key="item.id"
            :label="item.name"
            :value="item.id!"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="模板编码" prop="templateCode">
        <el-input
          v-model="queryParams.templateCode"
          placeholder="请输入模板编码"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="openForm('create')"
          v-hasPermi="['flymoo:prompt:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="编号" align="center" prop="id" width="80" />
      <el-table-column label="类别" align="center" prop="categoryId" width="140">
        <template #default="scope">{{ getCategoryName(scope.row.categoryId) }}</template>
      </el-table-column>
      <el-table-column label="模板编码" align="center" prop="templateCode" min-width="130" show-overflow-tooltip />
      <el-table-column label="版本" align="center" prop="version" width="70" />
      <el-table-column label="名称" align="center" prop="name" min-width="140" show-overflow-tooltip />
      <el-table-column
        label="系统提示词"
        align="center"
        prop="systemPrompt"
        min-width="180"
        show-overflow-tooltip
      />
      <el-table-column
        label="用户提示词"
        align="center"
        prop="userPrompt"
        min-width="180"
        show-overflow-tooltip
      />
      <el-table-column label="状态" align="center" prop="status" width="100">
        <template #default="scope">
          <el-switch
            v-model="scope.row.status"
            :active-value="0"
            :inactive-value="1"
            :disabled="!checkPermi(['flymoo:prompt:update'])"
            @change="handleStatusChange(scope.row)"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateFormatter"
      />
      <el-table-column label="操作" align="center" width="210" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="openVersions(scope.row)"
            v-hasPermi="['flymoo:prompt:query']"
          >
            版本
          </el-button>
          <el-button
            link
            type="primary"
            @click="openForm('update', scope.row)"
            v-hasPermi="['flymoo:prompt:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['flymoo:prompt:delete']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />
  </ContentWrap>

  <PromptForm ref="formRef" @success="getList" />

  <Dialog v-model="versionVisible" :title="`版本历史：${versionTemplateCode}`" width="900">
    <el-table v-loading="versionLoading" :data="versionList" size="small" border>
      <el-table-column label="版本" prop="version" width="70" align="center" />
      <el-table-column label="名称" prop="name" min-width="130" show-overflow-tooltip />
      <el-table-column label="系统提示词" prop="systemPrompt" min-width="160" show-overflow-tooltip />
      <el-table-column label="用户提示词" prop="userPrompt" min-width="160" show-overflow-tooltip />
      <el-table-column label="负面词" prop="negativePrompt" min-width="120" show-overflow-tooltip />
      <el-table-column label="变量" width="80" align="center">
        <template #default="{ row }">{{ row.variables?.length ?? 0 }}</template>
      </el-table-column>
      <el-table-column label="状态" prop="status" width="80" align="center">
        <template #default="{ row }">
          <el-tag size="small" :type="row.status === 0 ? 'success' : 'info'">
            {{ row.status === 0 ? '启用' : '停用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="创建时间" prop="createTime" width="170" :formatter="dateFormatter" />
      <el-table-column label="操作" width="80" align="center" fixed="right">
        <template #default="{ row }">
          <el-button
            link
            type="primary"
            @click="openVersionEdit(row)"
            v-hasPermi="['flymoo:prompt:update']"
          >
            编辑
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <template #footer>
      <el-button @click="versionVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { dateFormatter } from '@/utils/formatTime'
import { checkPermi } from '@/utils/permission'
import { CommonStatusEnum } from '@/utils/constants'
import * as PromptApi from '@/api/flymoo/prompt'
import * as PromptCategoryApi from '@/api/flymoo/promptCategory'
import PromptForm from './PromptForm.vue'

defineOptions({ name: 'FlymooPrompt' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<PromptApi.PromptVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  categoryId: undefined,
  templateCode: '',
  name: '',
  status: undefined
})
const queryFormRef = ref()
const categoryList = ref<PromptCategoryApi.PromptCategoryVO[]>([])

const getCategoryName = (categoryId: number) => {
  return categoryList.value.find((item) => item.id === categoryId)?.name ?? categoryId
}

const getList = async () => {
  loading.value = true
  try {
    const data = await PromptApi.getPromptPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

const formRef = ref()
const openForm = (type: string, row?: PromptApi.PromptVO) => {
  formRef.value.open(type, row)
}

const versionVisible = ref(false)
const versionLoading = ref(false)
const versionTemplateCode = ref('')
const versionList = ref<PromptApi.PromptVO[]>([])
const openVersions = async (row: PromptApi.PromptVO) => {
  versionTemplateCode.value = row.templateCode || `TPL${row.id}`
  versionVisible.value = true
  versionLoading.value = true
  try {
    versionList.value = await PromptApi.getPromptVersions(versionTemplateCode.value)
  } finally {
    versionLoading.value = false
  }
}
const openVersionEdit = (row: PromptApi.PromptVO) => {
  versionVisible.value = false
  openForm('update', row)
}

const handleStatusChange = async (row: PromptApi.PromptVO) => {
  try {
    const text = row.status === CommonStatusEnum.ENABLE ? '启用' : '禁用'
    await message.confirm('确认要"' + text + '""' + row.name + '"提示词吗?')
    await PromptApi.updatePromptStatus(row.id!, row.status!)
    message.success(t('common.updateSuccess'))
    await getList()
  } catch {
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  }
}

const handleDelete = async (id: number) => {
  try {
    await message.delConfirm()
    await PromptApi.deletePrompt(id)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

onMounted(async () => {
  categoryList.value = await PromptCategoryApi.getPromptCategoryList()
  await getList()
})
</script>