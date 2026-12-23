<template>
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
    >
      <el-form-item v-if="!categoryFixed" label="分类">
        <el-select v-model="categoryFilter" placeholder="请选择分类" clearable class="!w-240px">
          <el-option
            v-for="item in categories"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item v-if="!categoryFixed" label="类型" prop="materialType">
        <el-select
          v-model="queryParams.materialType"
          placeholder="请选择类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="item in MATERIAL_TYPE_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入素材名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="款号" prop="styleNo">
        <el-input
          v-model="queryParams.styleNo"
          placeholder="请输入款号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="颜色" prop="color">
        <el-input
          v-model="queryParams.color"
          placeholder="请输入颜色"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" />重置</el-button>
        <el-button type="primary" plain v-hasPermi="['flymoo:material:create']" @click="openUpload">
          <Icon icon="ep:upload" class="mr-5px" />上传
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="素材" align="center" width="90">
        <template #default="{ row }">
          <el-image
            v-if="row.materialType === MATERIAL_TYPE_IMAGE"
            class="h-60px w-60px cursor-pointer"
            :src="row.fileUrl"
            fit="cover"
            lazy
            @click="handlePreview(row)"
          />
          <video
            v-else
            class="h-60px w-60px cursor-pointer object-cover"
            :src="`${row.fileUrl}#t=0.1`"
            preload="metadata"
            muted
            @click="handlePreview(row)"
          ></video>
        </template>
      </el-table-column>
      <el-table-column
        label="名称"
        align="center"
        prop="name"
        min-width="140"
        show-overflow-tooltip
      />
      <el-table-column label="分类" align="center" prop="categoryId" width="110">
        <template #default="{ row }">{{ getCategoryName(row.categoryId) }}</template>
      </el-table-column>
      <el-table-column label="类型" align="center" prop="materialType" width="80">
        <template #default="{ row }">
          <el-tag :type="row.materialType === MATERIAL_TYPE_IMAGE ? 'success' : 'warning'">
            {{ getMaterialTypeLabel(row.materialType) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="分辨率" align="center" prop="resolution" width="110" />
      <el-table-column label="来源" align="center" prop="source" width="100">
        <template #default="{ row }">
          <el-tag :type="getMaterialSourceTag(row.source)">
            {{ getMaterialSourceLabel(row.source) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="款号" align="center" prop="styleNo" width="110" />
      <el-table-column label="颜色" align="center" prop="color" width="90" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateFormatter"
      />
      <el-table-column label="操作" align="center" width="180" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="handlePreview(row)">预览</el-button>
          <el-button
            v-if="!categoryFixed"
            link
            type="primary"
            v-hasPermi="['flymoo:material:update']"
            @click="openCategoryChange(row)"
          >
            改分类
          </el-button>
          <el-button
            link
            type="danger"
            v-hasPermi="['flymoo:material:delete']"
            @click="handleDelete(row.id)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="getList"
    />
  </ContentWrap>

  <MaterialUploadForm
    ref="uploadFormRef"
    :categories="categories"
    :fixed-category-id="categoryFixed ? categoryId : undefined"
    :source="source"
    @success="getList"
  />

  <Dialog v-model="categoryDialogVisible" title="修改分类" width="420">
    <el-form label-width="80px">
      <el-form-item label="素材名称">
        <el-input :model-value="currentMaterial?.name" disabled />
      </el-form-item>
      <el-form-item label="目标分类">
        <el-select v-model="targetCategoryId" placeholder="请选择分类" class="!w-240px">
          <el-option
            v-for="item in movableCategories"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="categorySubmitting" type="primary" @click="submitCategoryChange">
        确 定
      </el-button>
      <el-button @click="categoryDialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import type { FormInstance } from 'element-plus'
import { dateFormatter } from '@/utils/formatTime'
import { createImageViewer } from '@/components/ImageViewer'
import { createVideoViewer } from '@/components/VideoPlayer'
import * as MaterialApi from '@/api/flymoo/material'
import type { MaterialCategoryRespVO } from '@/api/flymoo/materialCategory'
import MaterialUploadForm from './MaterialUploadForm.vue'
import {
  MATERIAL_SOURCE_UPLOAD,
  MATERIAL_TYPE_IMAGE,
  MATERIAL_TYPE_OPTIONS,
  MATERIAL_TYPE_VIDEO,
  getMaterialSourceLabel,
  getMaterialSourceTag,
  getMaterialTypeLabel
} from './constants'

defineOptions({ name: 'FlymooMaterialList' })

const props = withDefaults(
  defineProps<{
    categories: MaterialCategoryRespVO[]
    categoryId?: number
    categoryFixed?: boolean
    source?: number
  }>(),
  { categoryFixed: false, source: MATERIAL_SOURCE_UPLOAD }
)
const emit = defineEmits<{ 'update:categoryId': [value?: number] }>()

const { t } = useI18n()
const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<MaterialApi.MaterialRespVO[]>([])
const queryFormRef = ref<FormInstance>()
const queryParams = reactive<MaterialApi.MaterialPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  materialType: undefined,
  name: '',
  styleNo: '',
  color: ''
})

const categoryFilter = computed({
  get: () => props.categoryId,
  set: (value?: number) => emit('update:categoryId', value)
})
const getCategoryName = (categoryId: number) =>
  props.categories.find((item) => item.id === categoryId)?.name ?? '-'

const getList = async () => {
  loading.value = true
  try {
    const data = await MaterialApi.getMaterialPage({
      ...queryParams,
      categoryId: props.categoryId
    })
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
  queryFormRef.value?.resetFields()
  queryParams.pageNo = 1
  // 分类由父级持有，清空后交给 watch 触发查询，避免重复请求
  if (!props.categoryFixed && props.categoryId !== undefined) {
    emit('update:categoryId', undefined)
    return
  }
  getList()
}

watch(
  () => props.categoryId,
  () => {
    queryParams.pageNo = 1
    getList()
  }
)

const uploadFormRef = ref<InstanceType<typeof MaterialUploadForm>>()
const openUpload = () => {
  uploadFormRef.value?.open(props.categoryId)
}

const handlePreview = (row: MaterialApi.MaterialRespVO) => {
  if (row.materialType === MATERIAL_TYPE_VIDEO) {
    createVideoViewer({ url: row.fileUrl })
    return
  }
  createImageViewer({ urlList: [row.fileUrl], zIndex: 9999999 })
}

const handleDelete = async (id: number) => {
  try {
    await message.delConfirm()
    await MaterialApi.deleteMaterial(id)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

const categoryDialogVisible = ref(false)
const categorySubmitting = ref(false)
const currentMaterial = ref<MaterialApi.MaterialRespVO>()
const targetCategoryId = ref<number>()
const movableCategories = computed(() =>
  props.categories.filter((item) => item.type === currentMaterial.value?.materialType)
)

const openCategoryChange = (row: MaterialApi.MaterialRespVO) => {
  currentMaterial.value = row
  targetCategoryId.value = row.categoryId
  categoryDialogVisible.value = true
}

const submitCategoryChange = async () => {
  if (!currentMaterial.value || !targetCategoryId.value) {
    message.error('请选择目标分类')
    return
  }
  categorySubmitting.value = true
  try {
    await MaterialApi.updateMaterialCategory(currentMaterial.value.id, targetCategoryId.value)
    message.success(t('common.updateSuccess'))
    categoryDialogVisible.value = false
    await getList()
  } finally {
    categorySubmitting.value = false
  }
}

onMounted(getList)
</script>
