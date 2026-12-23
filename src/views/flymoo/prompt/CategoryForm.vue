<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="600">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <el-form-item label="类别名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入类别名称" maxlength="64" />
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="3"
          placeholder="请输入描述"
          maxlength="512"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import * as PromptCategoryApi from '@/api/flymoo/promptCategory'

defineOptions({ name: 'FlymooPromptCategoryForm' })

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formType = ref('')
const formData = ref<PromptCategoryApi.PromptCategoryVO>({
  id: undefined,
  name: '',
  description: ''
})
const formRules = reactive({
  name: [{ required: true, message: '类别名称不能为空', trigger: 'blur' }]
})
const formRef = ref()

const open = (type: string, row?: PromptCategoryApi.PromptCategoryVO) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  formRef.value?.resetFields()
  formData.value = row ? { ...row } : { id: undefined, name: '', description: '' }
}
defineExpose({ open })

const emit = defineEmits(['success'])
const submitForm = async () => {
  const valid = await formRef.value.validate()
  if (!valid) return
  formLoading.value = true
  try {
    await PromptCategoryApi.savePromptCategory(formData.value)
    message.success(
      formType.value === 'create' ? t('common.createSuccess') : t('common.updateSuccess')
    )
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}
</script>