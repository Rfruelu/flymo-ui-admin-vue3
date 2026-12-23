<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="500">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="分类名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入分类名称" />
      </el-form-item>
      <el-form-item label="素材类型" prop="type">
        <!-- 素材的 materialType 冗余自分类，改类型会让已入库素材与分类不一致 -->
        <el-radio-group v-model="formData.type" :disabled="isUpdate">
          <el-radio-button
            v-for="item in MATERIAL_TYPE_OPTIONS"
            :key="item.value"
            :value="item.value"
          >
            {{ item.label }}
          </el-radio-button>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="排序" prop="sort">
        <el-input-number v-model="formData.sort" :min="0" controls-position="right" />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="formData.status" placeholder="请选择状态">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import * as MaterialCategoryApi from '@/api/flymoo/materialCategory'
import { MATERIAL_TYPE_IMAGE, MATERIAL_TYPE_OPTIONS } from './constants'

defineOptions({ name: 'FlymooMaterialCategoryForm' })

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const isUpdate = ref(false)
const formRef = ref<FormInstance>()
const formData = ref<MaterialCategoryApi.MaterialCategorySaveReqVO>({
  name: '',
  type: MATERIAL_TYPE_IMAGE,
  sort: 0,
  status: CommonStatusEnum.ENABLE
})
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '分类名称不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '素材类型不能为空', trigger: 'change' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})

const open = async (
  row?: MaterialCategoryApi.MaterialCategoryRespVO,
  defaultType = MATERIAL_TYPE_IMAGE
) => {
  dialogVisible.value = true
  isUpdate.value = !!row
  dialogTitle.value = row ? '编辑分类' : '新增分类'
  formData.value = row
    ? { id: row.id, name: row.name, type: row.type, sort: row.sort, status: row.status }
    : {
        id: undefined,
        name: '',
        type: defaultType,
        sort: 0,
        status: CommonStatusEnum.ENABLE
      }
  await nextTick()
  formRef.value?.clearValidate()
}
defineExpose({ open })

const emit = defineEmits<{ success: [] }>()
const submitForm = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  formLoading.value = true
  try {
    await MaterialCategoryApi.saveMaterialCategory(formData.value)
    message.success(isUpdate.value ? t('common.updateSuccess') : t('common.createSuccess'))
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}
</script>
