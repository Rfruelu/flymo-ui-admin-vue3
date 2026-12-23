<template>
  <Dialog v-model="dialogVisible" title="新建上新" width="900">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="150px"
    >
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="业务单号" prop="businessKey">
            <el-input v-model="formData.businessKey" placeholder="请输入业务单号" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="开发年份" prop="developYear">
            <el-input v-model="formData.developYear" placeholder="如 2026" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="季节" prop="season">
            <el-select
              v-model="formData.season"
              placeholder="请选择季节"
              filterable
              allow-create
              default-first-option
              class="!w-1/1"
            >
              <el-option v-for="s in seasonOptions" :key="s" :label="s" :value="s" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="主推平台" prop="mainPlatform">
            <el-input v-model="formData.mainPlatform" placeholder="请输入主推平台编码" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="是否重点款" prop="keyStyle">
            <el-switch v-model="formData.keyStyle" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="样衣交付计划开始" prop="sampleDeliveryStartTime">
            <el-date-picker
              v-model="formData.sampleDeliveryStartTime"
              type="datetime"
              value-format="x"
              placeholder="选择样衣交付计划开始时间"
              class="!w-1/1"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="搭配方案审核人" prop="stylingPlanReviewerIds">
            <el-select
              v-model="formData.stylingPlanReviewerIds"
              multiple
              filterable
              placeholder="请选择顺序会签人"
              class="!w-1/1"
            >
              <el-option
                v-for="user in userOptions"
                :key="user.id"
                :label="user.nickname"
                :value="user.id"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="页面审核人" prop="pageReviewerIds">
            <el-select
              v-model="formData.pageReviewerIds"
              multiple
              filterable
              placeholder="请选择页面审核人"
              class="!w-1/1"
            >
              <el-option
                v-for="user in userOptions"
                :key="user.id"
                :label="user.nickname"
                :value="user.id"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="需要静物图补色" prop="needStillImageColorCorrection">
            <el-switch v-model="formData.needStillImageColorCorrection" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="需要视频脚本" prop="needVideoScriptProduction">
            <el-switch v-model="formData.needVideoScriptProduction" />
          </el-form-item>
        </el-col>
      </el-row>

      <el-form-item label="节点办理人">
        <div class="w-1/1">
          <div v-for="(row, index) in assigneeRows" :key="index" class="mb-8px flex items-center">
            <el-select v-model="row.key" filterable placeholder="选择节点变量" class="!w-300px">
              <el-option
                v-for="item in assigneeKeyOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
            <el-select
              v-model="row.value"
              filterable
              placeholder="选择办理人"
              class="!w-220px ml-8px"
            >
              <el-option
                v-for="user in userOptions"
                :key="user.id"
                :label="user.nickname"
                :value="String(user.id)"
              />
            </el-select>
            <el-button link type="danger" class="ml-8px" @click="assigneeRows.splice(index, 1)">
              <Icon icon="ep:delete" />
            </el-button>
          </div>
          <el-button type="primary" plain @click="addAssigneeRow">
            <Icon icon="ep:plus" class="mr-5px" />添加办理人
          </el-button>
        </div>
      </el-form-item>

      <el-form-item label="上新平台">
        <div class="w-1/1">
          <div v-for="(row, index) in launchTargetRows" :key="index" class="mb-8px flex items-center">
            <el-input v-model="row.platformCode" placeholder="平台编码" class="!w-160px" />
            <el-select
              v-model="row.assignee"
              filterable
              placeholder="负责人"
              class="!w-180px ml-8px"
            >
              <el-option
                v-for="user in userOptions"
                :key="user.id"
                :label="user.nickname"
                :value="user.id"
              />
            </el-select>
            <el-date-picker
              v-model="row.deadline"
              type="datetime"
              value-format="x"
              placeholder="截止时间"
              class="!w-220px ml-8px"
            />
            <el-button link type="danger" class="ml-8px" @click="launchTargetRows.splice(index, 1)">
              <Icon icon="ep:delete" />
            </el-button>
          </div>
          <el-button type="primary" plain @click="addLaunchTargetRow">
            <Icon icon="ep:plus" class="mr-5px" />添加平台
          </el-button>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { FormRules } from 'element-plus'
import { getSimpleUserList, type UserVO } from '@/api/system/user'
import {
  createLaunchProcess,
  type LaunchProcessCreateReqVO,
  type LaunchTargetVO
} from '@/api/flymoo/launchProcess'

defineOptions({ name: 'FlymooLaunchProcessForm' })

const message = useMessage()

interface AssigneeRow {
  key: string
  value: string
}
interface LaunchTargetRow {
  platformCode: string
  assignee: number | undefined
  deadline: number | undefined
}

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref()
const userOptions = ref<UserVO[]>([])
const seasonOptions = ['春', '夏', '秋', '冬']
const assigneeKeyOptions = [
  { value: 'sampleDeliveryAssignee', label: '样衣交付 sampleDeliveryAssignee' },
  { value: 'confirmSampleAssignee', label: '确认样衣 confirmSampleAssignee' },
  { value: 'stillPhotoAssignee', label: '静物拍摄 stillPhotoAssignee' },
  { value: 'stillImageColorCorrectionAssignAssignee', label: '静物补色分发 stillImageColorCorrectionAssignAssignee' },
  { value: 'stillImageColorCorrectionAssignee', label: '静物补色 stillImageColorCorrectionAssignee' },
  { value: 'stillImageColorCorrectionReviewAssignee', label: '静物补色审核 stillImageColorCorrectionReviewAssignee' },
  { value: 'copyOutputAssignee', label: '文案输出 copyOutputAssignee' },
  { value: 'copyReviewAssignee', label: '文案审核 copyReviewAssignee' },
  { value: 'stylingPlanOutputAssignee', label: '搭配方案输出 stylingPlanOutputAssignee' },
  { value: 'imageGenerationAssignAssignee', label: 'AI 图片生成分发 imageGenerationAssignAssignee' },
  { value: 'imageGenerationAssignee', label: 'AI 图片生成 imageGenerationAssignee' },
  { value: 'imageReviewL1Assignee', label: 'AI 图片初审 imageReviewL1Assignee' },
  { value: 'imageGenerationAfterL1Assignee', label: '初审后生成 imageGenerationAfterL1Assignee' },
  { value: 'imageReviewL2Assignee', label: 'AI 图片二审 imageReviewL2Assignee' },
  { value: 'retouchAssignAssignee', label: '模特图修图分发 retouchAssignAssignee' },
  { value: 'retouchAssignee', label: '模特图修图 retouchAssignee' },
  { value: 'retouchReviewAssignee', label: '模特图修图审核 retouchReviewAssignee' },
  { value: 'stillImageRetouchAssignAssignee', label: '静物修图分发 stillImageRetouchAssignAssignee' },
  { value: 'stillImageRetouchAssignee', label: '静物修图 stillImageRetouchAssignee' },
  { value: 'stillImageRetouchReviewAssignee', label: '静物修图审核 stillImageRetouchReviewAssignee' },
  { value: 'videoScriptProductionAssignee', label: '视频脚本制作 videoScriptProductionAssignee' },
  { value: 'videoScriptReviewAssignee', label: '视频脚本审核 videoScriptReviewAssignee' },
  { value: 'videoProductionAssignee', label: '视频制作 videoProductionAssignee' },
  { value: 'videoReviewAssignee', label: '视频审核 videoReviewAssignee' },
  { value: 'pageProductionAssignAssignee', label: '页面制作分发 pageProductionAssignAssignee' },
  { value: 'pageProductionAssignee', label: '页面制作 pageProductionAssignee' },
  { value: 'pageLaunchAssignAssignee', label: '页面上新分发 pageLaunchAssignAssignee' }
]

const formData = ref({
  businessKey: '',
  developYear: '',
  season: '',
  mainPlatform: '',
  keyStyle: false,
  sampleDeliveryStartTime: undefined as number | undefined,
  stylingPlanReviewerIds: [] as number[],
  pageReviewerIds: [] as number[],
  needStillImageColorCorrection: false,
  needVideoScriptProduction: false
})
const assigneeRows = ref<AssigneeRow[]>([])
const launchTargetRows = ref<LaunchTargetRow[]>([])

const formRules = reactive<FormRules>({
  businessKey: [{ required: true, message: '业务单号不能为空', trigger: 'blur' }],
  developYear: [{ required: true, message: '开发年份不能为空', trigger: 'blur' }],
  season: [{ required: true, message: '季节不能为空', trigger: 'change' }],
  mainPlatform: [{ required: true, message: '主推平台不能为空', trigger: 'blur' }],
  sampleDeliveryStartTime: [
    { required: true, message: '样衣交付计划开始时间不能为空', trigger: 'change' }
  ],
  stylingPlanReviewerIds: [
    { required: true, type: 'array', min: 1, message: '搭配方案审核人不能为空', trigger: 'change' }
  ],
  pageReviewerIds: [
    { required: true, type: 'array', min: 1, message: '页面审核人不能为空', trigger: 'change' }
  ]
})

const addAssigneeRow = () => assigneeRows.value.push({ key: '', value: '' })
const addLaunchTargetRow = () =>
  launchTargetRows.value.push({ platformCode: '', assignee: undefined, deadline: undefined })

const resetForm = () => {
  formData.value = {
    businessKey: '',
    developYear: '',
    season: '',
    mainPlatform: '',
    keyStyle: false,
    sampleDeliveryStartTime: undefined,
    stylingPlanReviewerIds: [],
    pageReviewerIds: [],
    needStillImageColorCorrection: false,
    needVideoScriptProduction: false
  }
  assigneeRows.value = [{ key: 'sampleDeliveryAssignee', value: '' }]
  launchTargetRows.value = [{ platformCode: '', assignee: undefined, deadline: undefined }]
  formRef.value?.resetFields()
}

const open = async () => {
  dialogVisible.value = true
  resetForm()
  userOptions.value = await getSimpleUserList()
}
defineExpose({ open })

const emit = defineEmits(['success'])
const submitForm = async () => {
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  const assignees: Record<string, string> = {}
  for (const row of assigneeRows.value) {
    if (!row.key || !row.value) {
      message.warning('请完善节点办理人的键与办理人')
      return
    }
    assignees[row.key] = row.value
  }
  if (Object.keys(assignees).length === 0) {
    message.warning('请至少添加一个节点办理人')
    return
  }
  if (launchTargetRows.value.length === 0) {
    message.warning('请至少添加一个上新平台')
    return
  }
  const launchTargets: LaunchTargetVO[] = []
  for (const row of launchTargetRows.value) {
    if (!row.platformCode || row.assignee == null || row.deadline == null) {
      message.warning('请完善上新平台的编码、负责人与截止时间')
      return
    }
    launchTargets.push({
      platformCode: row.platformCode,
      assignee: row.assignee,
      deadline: row.deadline
    })
  }
  formLoading.value = true
  try {
    const data: LaunchProcessCreateReqVO = {
      ...formData.value,
      sampleDeliveryStartTime: formData.value.sampleDeliveryStartTime!,
      assignees,
      launchTargets
    }
    await createLaunchProcess(data)
    message.success('新建上新成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}
</script>