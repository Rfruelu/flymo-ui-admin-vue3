<template>
  <el-row :gutter="20">
    <el-col :span="4" :xs="24">
      <ContentWrap class="h-1/1">
        <div class="mb-10px flex flex-wrap items-center justify-between gap-5px">
          <el-radio-group v-model="categoryType" size="small" @change="handleTypeChange">
            <el-radio-button
              v-for="item in MATERIAL_TYPE_OPTIONS"
              :key="item.value"
              :value="item.value"
            >
              {{ item.label }}
            </el-radio-button>
          </el-radio-group>
          <el-button
            link
            type="primary"
            v-hasPermi="['flymoo:material-category:create']"
            @click="openCategoryForm()"
          >
            <Icon icon="ep:plus" />新增
          </el-button>
        </div>
        <el-button link type="primary" class="mb-5px" @click="selectedCategoryId = undefined">
          全部素材
        </el-button>
        <el-tree
          ref="categoryTreeRef"
          v-loading="categoryLoading"
          :data="typeCategories"
          :props="{ label: 'name' }"
          :expand-on-click-node="false"
          node-key="id"
          default-expand-all
          highlight-current
          @node-click="handleCategoryClick"
        >
          <template #default="{ data }">
            <div class="flex flex-1 items-center justify-between pr-5px">
              <span>{{ data.name }}</span>
              <span class="ml-5px">
                <Icon
                  icon="ep:edit"
                  class="mr-8px cursor-pointer"
                  v-hasPermi="['flymoo:material-category:update']"
                  @click.stop="openCategoryForm(data)"
                />
                <Icon
                  icon="ep:delete"
                  class="cursor-pointer"
                  v-hasPermi="['flymoo:material-category:delete']"
                  @click.stop="handleDeleteCategory(data)"
                />
              </span>
            </div>
          </template>
        </el-tree>
        <el-empty
          v-if="!categoryLoading && typeCategories.length === 0"
          description="暂无分类"
          :image-size="60"
        />
      </ContentWrap>
    </el-col>
    <el-col :span="20" :xs="24">
      <MaterialList v-model:category-id="selectedCategoryId" :categories="categories" />
    </el-col>
  </el-row>

  <MaterialCategoryForm ref="categoryFormRef" @success="loadCategories" />
</template>

<script setup lang="ts">
import type { TreeInstance } from 'element-plus'
import * as MaterialCategoryApi from '@/api/flymoo/materialCategory'
import MaterialList from './MaterialList.vue'
import MaterialCategoryForm from './MaterialCategoryForm.vue'
import { MATERIAL_TYPE_IMAGE, MATERIAL_TYPE_OPTIONS, MATERIAL_TYPE_VIDEO } from './constants'

defineOptions({ name: 'FlymooMaterial' })

const { t } = useI18n()
const message = useMessage()

const categories = ref<MaterialCategoryApi.MaterialCategoryRespVO[]>([])
const categoryLoading = ref(false)
const categoryType = ref<number>(MATERIAL_TYPE_IMAGE)
const selectedCategoryId = ref<number>()
const categoryTreeRef = ref<TreeInstance>()

const typeCategories = computed(() =>
  categories.value.filter((item) => item.type === categoryType.value)
)

const loadCategories = async () => {
  categoryLoading.value = true
  try {
    const [images, videos] = await Promise.all([
      MaterialCategoryApi.getMaterialCategoryList(MATERIAL_TYPE_IMAGE),
      MaterialCategoryApi.getMaterialCategoryList(MATERIAL_TYPE_VIDEO)
    ])
    categories.value = [...images, ...videos].sort((a, b) => a.sort - b.sort)
  } finally {
    categoryLoading.value = false
  }
}

const handleTypeChange = () => {
  selectedCategoryId.value = undefined
}

const handleCategoryClick = (data: MaterialCategoryApi.MaterialCategoryRespVO) => {
  selectedCategoryId.value = data.id
}

watch(selectedCategoryId, (value) => {
  categoryTreeRef.value?.setCurrentKey(value ?? null)
})

const categoryFormRef = ref<InstanceType<typeof MaterialCategoryForm>>()
const openCategoryForm = (row?: MaterialCategoryApi.MaterialCategoryRespVO) => {
  categoryFormRef.value?.open(row, categoryType.value)
}

const handleDeleteCategory = async (row: MaterialCategoryApi.MaterialCategoryRespVO) => {
  try {
    await message.delConfirm(`是否确认删除分类「${row.name}」？`)
    // 分类被素材引用时后端拒删，错误文案由 axios 拦截器统一弹出，这里只阻止后续成功流程
    await MaterialCategoryApi.deleteMaterialCategory(row.id)
    message.success(t('common.delSuccess'))
    if (selectedCategoryId.value === row.id) selectedCategoryId.value = undefined
    await loadCategories()
  } catch {}
}

onMounted(loadCategories)
</script>
