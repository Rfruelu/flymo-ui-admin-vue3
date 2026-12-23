<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="860">
    <el-alert
      class="mb-15px"
      type="info"
      :closable="false"
      :title="
        formType === 'create'
          ? '提示词按模板编码版本化保存：后续修改会生成新版本，历史任务快照不受影响'
          : '保存修改会生成新版本（旧版本保留供历史任务快照还原），模板编码不可修改'
      "
    />
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
    >
      <el-form-item label="类别" prop="categoryId">
        <el-select v-model="formData.categoryId" placeholder="请选择类别" class="!w-full">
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
          v-model="formData.templateCode"
          :disabled="formType === 'update'"
          placeholder="字母/数字/下划线/中划线，1-64 位，例如 WHITE_BG"
          maxlength="64"
        />
        <div v-if="formType === 'update'" class="mt-2px text-12px text-gray-400">
          当前版本 v{{ formData.version }}
        </div>
      </el-form-item>
      <el-form-item label="名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入名称" maxlength="128" />
      </el-form-item>
      <el-form-item label="系统提示词" prop="systemPrompt">
        <el-input
          v-model="formData.systemPrompt"
          type="textarea"
          :rows="4"
          placeholder="请输入系统提示词"
        />
      </el-form-item>
      <el-form-item label="用户提示词" prop="userPrompt">
        <el-input
          v-model="formData.userPrompt"
          type="textarea"
          :rows="6"
          placeholder="请输入用户提示词，变量占位符格式 {{variableName}}"
        />
      </el-form-item>
      <el-form-item label="负面词" prop="negativePrompt">
        <el-input
          v-model="formData.negativePrompt"
          type="textarea"
          :rows="2"
          placeholder="例如：blurry, low quality"
        />
      </el-form-item>
      <el-form-item label="模板变量">
        <div class="w-full">
          <el-table :data="formData.variables" size="small" border>
            <el-table-column label="变量名" min-width="130">
              <template #default="{ row }">
                <el-input v-model="row.name" size="small" placeholder="如 styleNo" maxlength="64" />
              </template>
            </el-table-column>
            <el-table-column label="显示名" min-width="130">
              <template #default="{ row }">
                <el-input v-model="row.label" size="small" placeholder="如 款号" maxlength="64" />
              </template>
            </el-table-column>
            <el-table-column label="必填" width="70" align="center">
              <template #default="{ row }">
                <el-checkbox v-model="row.required" />
              </template>
            </el-table-column>
            <el-table-column label="默认值" min-width="140">
              <template #default="{ row }">
                <el-input v-model="row.defaultValue" size="small" maxlength="256" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="70" align="center">
              <template #default="{ $index }">
                <el-button link type="danger" @click="removeVariable($index)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>
          <el-button size="small" class="mt-8px" @click="addVariable">
            <Icon icon="ep:plus" class="mr-5px" />添加变量
          </el-button>
        </div>
      </el-form-item>
      <el-form-item label="目标节点" prop="targetNode">
        <el-input v-model="formData.targetNode" placeholder="可选，如 IMAGE_GENERATION" maxlength="64" />
      </el-form-item>
      <el-form-item label="模型能力" prop="modelCapability">
        <el-input v-model="formData.modelCapability" placeholder="可选，如 IMAGE_EDIT" maxlength="64" />
      </el-form-item>
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="2"
          placeholder="请输入描述"
          maxlength="512"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import * as PromptApi from '@/api/flymoo/prompt'
import * as PromptCategoryApi from '@/api/flymoo/promptCategory'

defineOptions({ name: 'FlymooPromptForm' })

const { t } = useI18n()
const message = useMessage()

interface VariableRow {
  name: string
  label: string
  required: boolean
  defaultValue: string
}

const emptyForm = () => ({
  id: undefined as number | undefined,
  categoryId: undefined as number | undefined,
  templateCode: '',
  version: 0,
  name: '',
  systemPrompt: '',
  userPrompt: '',
  negativePrompt: '',
  variables: [] as VariableRow[],
  targetNode: '',
  modelCapability: '',
  description: '',
  status: CommonStatusEnum.ENABLE
})

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formType = ref('')
const formData = ref(emptyForm())
const formRules = reactive({
  categoryId: [{ required: true, message: '类别不能为空', trigger: 'change' }],
  templateCode: [
    { required: true, message: '模板编码不能为空', trigger: 'blur' },
    {
      pattern: /^[A-Za-z0-9_-]{1,64}$/,
      message: '模板编码只允许字母/数字/下划线/中划线，1-64 位',
      trigger: 'blur'
    }
  ],
  name: [{ required: true, message: '名称不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const formRef = ref()
const categoryList = ref<PromptCategoryApi.PromptCategoryVO[]>([])

const addVariable = () => {
  formData.value.variables.push({ name: '', label: '', required: false, defaultValue: '' })
}
const removeVariable = (index: number) => {
  formData.value.variables.splice(index, 1)
}

const open = async (type: string, row?: PromptApi.PromptVO) => {
  dialogVisible.value = true
  dialogTitle.value =
    type === 'create' ? t('action.create') : `编辑提示词（基于 v${row?.version ?? 1} 生成新版本）`
  formType.value = type
  formRef.value?.resetFields()
  formData.value = row
    ? {
        id: row.id,
        categoryId: row.categoryId,
        templateCode: row.templateCode ?? '',
        version: row.version ?? 1,
        name: row.name,
        systemPrompt: row.systemPrompt ?? '',
        userPrompt: row.userPrompt ?? '',
        negativePrompt: row.negativePrompt ?? '',
        variables: (row.variables ?? []).map((item) => ({
          name: item.name,
          label: item.label ?? '',
          required: !!item.required,
          defaultValue: item.defaultValue ?? ''
        })),
        targetNode: row.targetNode ?? '',
        modelCapability: row.modelCapability ?? '',
        description: row.description ?? '',
        status: row.status ?? CommonStatusEnum.ENABLE
      }
    : emptyForm()
  if (categoryList.value.length === 0) {
    categoryList.value = await PromptCategoryApi.getPromptCategoryList()
  }
}
defineExpose({ open })

const emit = defineEmits(['success'])
const submitForm = async () => {
  const valid = await formRef.value.validate()
  if (!valid) return
  formLoading.value = true
  try {
    const variables = formData.value.variables
      .map((item) => ({
        name: item.name.trim(),
        label: item.label.trim(),
        required: item.required,
        defaultValue: item.defaultValue.trim()
      }))
      .filter((item) => item.name || item.label || item.defaultValue)
    await PromptApi.savePrompt({
      id: formType.value === 'update' ? formData.value.id : undefined,
      categoryId: formData.value.categoryId!,
      templateCode: formType.value === 'create' ? formData.value.templateCode.trim() : undefined,
      name: formData.value.name,
      systemPrompt: formData.value.systemPrompt,
      userPrompt: formData.value.userPrompt,
      negativePrompt: formData.value.negativePrompt,
      variables,
      targetNode: formData.value.targetNode || undefined,
      modelCapability: formData.value.modelCapability || undefined,
      description: formData.value.description,
      status: formData.value.status
    })
    message.success(
      formType.value === 'create' ? t('common.createSuccess') : '已生成新版本'
    )
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}
</script>
