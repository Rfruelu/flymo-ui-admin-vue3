<template>
  <div v-loading="loading">
    <MaterialList
      v-if="propCategory"
      :categories="categories"
      :category-id="propCategory.id"
      :source="MATERIAL_SOURCE_PROP"
      category-fixed
    />
    <ContentWrap v-else-if="!loading">
      <el-empty :description="`未找到「${PROP_CATEGORY_NAME}」分类，请先创建`">
        <el-button
          type="primary"
          :loading="creating"
          v-hasPermi="['flymoo:material-category:create']"
          @click="createPropCategory"
        >
          <Icon icon="ep:plus" class="mr-5px" />创建道具分类
        </el-button>
      </el-empty>
    </ContentWrap>
  </div>
</template>

<script setup lang="ts">
import { CommonStatusEnum } from '@/utils/constants'
import * as MaterialCategoryApi from '@/api/flymoo/materialCategory'
import MaterialList from './MaterialList.vue'
import {
  MATERIAL_SOURCE_PROP,
  MATERIAL_TYPE_IMAGE,
  MATERIAL_TYPE_VIDEO,
  PROP_CATEGORY_NAME
} from './constants'

defineOptions({ name: 'FlymooMaterialProp' })

const message = useMessage()

const loading = ref(true)
const creating = ref(false)
const categories = ref<MaterialCategoryApi.MaterialCategoryRespVO[]>([])
const propCategory = computed(() =>
  categories.value.find((item) => item.name === PROP_CATEGORY_NAME)
)

const loadCategories = async () => {
  loading.value = true
  try {
    const [images, videos] = await Promise.all([
      MaterialCategoryApi.getMaterialCategoryList(MATERIAL_TYPE_IMAGE),
      MaterialCategoryApi.getMaterialCategoryList(MATERIAL_TYPE_VIDEO)
    ])
    categories.value = [...images, ...videos].sort((a, b) => a.sort - b.sort)
  } finally {
    loading.value = false
  }
}

const createPropCategory = async () => {
  creating.value = true
  try {
    await MaterialCategoryApi.saveMaterialCategory({
      name: PROP_CATEGORY_NAME,
      type: MATERIAL_TYPE_IMAGE,
      sort: 0,
      status: CommonStatusEnum.ENABLE
    })
    message.success('道具分类已创建')
    await loadCategories()
  } finally {
    creating.value = false
  }
}

onMounted(loadCategories)
</script>
