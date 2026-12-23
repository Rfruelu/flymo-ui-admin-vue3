<template>
  <Dialog v-model="dialogVisible" title="任务办理" width="900">
    <div v-loading="loading">
      <el-descriptions :column="2" border>
        <el-descriptions-item label="任务 ID">{{ detail?.taskId }}</el-descriptions-item>
        <el-descriptions-item label="业务主表 ID">{{ detail?.processId }}</el-descriptions-item>
        <el-descriptions-item label="节点">{{
          getNodeLabel(detail?.nodeCode)
        }}</el-descriptions-item>
        <el-descriptions-item label="分支">{{ branchLabel }}</el-descriptions-item>
      </el-descriptions>

      <div class="mt-12px flex flex-wrap items-center gap-10px">
        <el-button v-if="canTriggerBranch" type="primary" plain @click="openManualBranch">
          发起支线
        </el-button>
        <el-button v-if="canTriggerReshoot" type="warning" plain @click="openReshoot">
          补 拍
        </el-button>
        <el-button v-if="canOpenAiGeneration" type="primary" plain @click="openAiGeneration">
          AI 生成
        </el-button>
        <el-button v-if="canReturnToVideo" type="warning" plain @click="returnToVideoTask">
          返回当前视频任务
        </el-button>
        <el-button v-if="canTerminate" type="danger" plain @click="terminateProcess">
          终 止
        </el-button>
      </div>

      <el-alert
        v-if="detail?.frozen"
        class="mt-12px"
        type="warning"
        :closable="false"
        show-icon
        title="当前上新已冻结，暂不可提交"
        :description="frozenHint"
      />

      <ContentWrap title="款式列表" class="mt-12px">
        <StyleConfirmPanel
          v-if="isStillPhoto"
          :key="detail?.taskId"
          :process-id="detail?.processId ?? 0"
          :task-id="detail?.taskId ?? ''"
          :styles="detail?.styles ?? []"
          @confirmed="detail!.styles = $event"
        />
        <el-table v-else :data="detail?.styles ?? []" size="small">
          <el-table-column label="款号" align="center" prop="styleNo" />
          <el-table-column label="款式名" align="center" prop="styleName" />
          <el-table-column label="颜色" align="center" prop="color" />
          <el-table-column label="排序" align="center" prop="sort" width="80" />
          <template #empty>暂无款式</template>
        </el-table>
      </ContentWrap>

      <ContentWrap title="节点计划" class="mt-12px">
        <el-form label-width="100px" :inline="true">
          <el-form-item label="计划开始">
            <el-date-picker
              v-model="planForm.planStartTime"
              type="datetime"
              value-format="x"
              placeholder="选择计划开始时间"
              class="!w-220px"
            />
          </el-form-item>
          <el-form-item label="计划结束">
            <el-date-picker
              v-model="planForm.planEndTime"
              type="datetime"
              value-format="x"
              placeholder="选择计划结束时间"
              class="!w-220px"
            />
          </el-form-item>
          <el-form-item label="计划耗时(分)">
            <el-input-number v-model="planForm.planDuration" :min="0" :step="10" class="!w-160px" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" :loading="planSaving" @click="savePlan">保 存</el-button>
          </el-form-item>
        </el-form>
      </ContentWrap>

      <CountersignPanel
        v-if="isCountersign"
        :task-id="detail?.taskId ?? ''"
        class="mt-12px"
        @success="onCountersignSuccess"
      />

      <PlatformLaunchPanel
        v-else-if="isLaunch"
        :task-id="detail?.taskId ?? ''"
        class="mt-12px"
        @success="onCountersignSuccess"
      />

      <template v-else>
        <el-alert
          v-if="isReworkRouteNode"
          class="mt-12px"
          type="warning"
          :closable="false"
          show-icon
          title="页面整改：请选择整改路线后提交"
          description="页面制作/上新已驳回至搭配方案输出。提交后流程按所选路线重做，进入页面制作分发时整改状态自动清除。"
        />
        <el-alert
          v-else-if="showReworkSource"
          class="mt-12px"
          type="info"
          :closable="false"
          show-icon
          title="页面整改重做"
          :description="reworkSourceHint"
        />

        <ContentWrap title="节点表单" class="mt-12px">
          <template v-if="formSections.length">
            <div v-for="section in formSections" :key="section.key" class="mb-16px last:mb-0">
              <div
                v-if="section.title"
                class="mb-8px border-l-4 border-primary pl-8px text-14px font-bold"
              >
                {{ section.title }}
              </div>
              <form-create
                v-model:api="section.api"
                :rule="section.rule"
                v-model="section.value"
                :option="formOption"
              />
            </div>
          </template>
          <el-empty v-else description="该节点暂无表单，请直接选择决定并提交" />
        </ContentWrap>

        <el-form label-width="100px" class="mt-12px">
          <el-form-item v-if="isReworkRouteNode" label="整改路线" required>
            <el-radio-group v-model="pageReworkRoute">
              <el-radio
                v-for="item in PAGE_REWORK_ROUTE_OPTIONS"
                :key="item.value"
                :value="item.value"
              >
                {{ item.label }}
              </el-radio>
            </el-radio-group>
          </el-form-item>
          <el-form-item label="决定" required>
            <el-select v-model="decision" placeholder="请选择决定" class="!w-320px">
              <el-option
                v-for="item in decisionOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="审核意见">
            <el-input
              v-model="comment"
              type="textarea"
              :rows="3"
              placeholder="请输入审核意见（审核节点必填）"
            />
          </el-form-item>
        </el-form>
      </template>
    </div>
    <template #footer>
      <el-button
        v-if="!isCountersign && !isLaunch"
        :disabled="detail?.frozen || submitting"
        :loading="submitting"
        type="primary"
        @click="submit"
      >
        提 交
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>

  <ManualBranchForm ref="manualBranchFormRef" @success="onCountersignSuccess" />
  <ReshootForm ref="reshootFormRef" @success="onCountersignSuccess" />
  <AiGenerationDialog ref="aiGenerationDialogRef" />
</template>

<script setup lang="ts">
import type { Api as FormCreateApi } from '@form-create/element-ui'
import { useFormCreate } from '@/plugins/formCreate'
import { decodeConf, decodeFields } from '@/utils/formCreate'
import { getForm, type FormVO } from '@/api/bpm/form'
import {
  getLaunchTask,
  completeLaunchTask,
  type LaunchTaskDetailRespVO,
  type NodeOutputItemVO
} from '@/api/flymoo/launchTask'
import { saveNodePlan, getNodePlanList } from '@/api/flymoo/launchNodePlan'
import {
  getNodeLabel,
  getDecisionLabel,
  getPageReworkRouteLabel,
  PAGE_REWORK_ROUTE_OPTIONS,
  MANUAL_BRANCH_ALLOWED_NODES,
  RESHOOT_NODES
} from '../constants'
import { terminateLaunchProcess } from '@/api/flymoo/launchProcess'
import { checkPermi } from '@/utils/permission'
import { ElMessageBox } from 'element-plus'
import CountersignPanel from './CountersignPanel.vue'
import PlatformLaunchPanel from './PlatformLaunchPanel.vue'
import ManualBranchForm from './ManualBranchForm.vue'
import ReshootForm from './ReshootForm.vue'
import StyleConfirmPanel from './StyleConfirmPanel.vue'
import AiGenerationDialog from './AiGenerationDialog.vue'

defineOptions({ name: 'FlymooLaunchTaskDetail' })
useFormCreate()

const message = useMessage()

/** 携带「组件输出」配置的表单规则（设计器 props 随表单保存） */
interface OutputFieldRule {
  type?: string
  field?: string
  formGroup?: string
  props?: { outputCode?: string; dataType?: string; processId?: number }
  children?: OutputFieldRule[]
}

interface FormSection {
  key: string
  title: string
  rule: OutputFieldRule[]
  value: Record<string, unknown>
  api?: FormCreateApi
}

interface ImageAsset {
  materialId?: number
  url: string
  name: string
}

const dialogVisible = ref(false)
const loading = ref(false)
const submitting = ref(false)
const detail = ref<LaunchTaskDetailRespVO>()
const decision = ref('')
const comment = ref('')
const pageReworkRoute = ref('')
const formSections = ref<FormSection[]>([])
const formOption = ref<Record<string, unknown>>({})

const planForm = ref<{ planStartTime?: number; planEndTime?: number; planDuration: number }>({
  planStartTime: undefined,
  planEndTime: undefined,
  planDuration: 0
})
const planSaving = ref(false)

const decisionOptions = computed(() =>
  (detail.value?.allowedDecisions ?? []).map((value) => ({ value, label: getDecisionLabel(value) }))
)
const branchLabel = computed(() =>
  detail.value?.branchType === 'MANUAL_PAGE_BRANCH' ? '手动页面支线' : '主线'
)
const COUNTERSIGN_NODES = ['STYLING_PLAN_REVIEW', 'PAGE_REVIEW', 'MANUAL_PAGE_REVIEW']
const isCountersign = computed(() => COUNTERSIGN_NODES.includes(detail.value?.nodeCode ?? ''))
const LAUNCH_NODES = ['PRODUCT_LAUNCH', 'MANUAL_PRODUCT_LAUNCH']
const isLaunch = computed(() => LAUNCH_NODES.includes(detail.value?.nodeCode ?? ''))
const isStillPhoto = computed(() => detail.value?.nodeCode === 'STILL_PHOTO')
const AI_GENERATION_NODES = [
  'STILL_IMAGE_COLOR_CORRECTION',
  'IMAGE_GENERATION',
  'STILL_PHOTO_RESHOOT',
  'IMAGE_GENERATION_AFTER_L1',
  'VIDEO_PRODUCTION'
]
const canOpenAiGeneration = computed(
  () =>
    !!detail.value &&
    AI_GENERATION_NODES.includes(detail.value.nodeCode) &&
    checkPermi(['flymoo:ai-generation:query'])
)
const canReturnToVideo = computed(
  () =>
    detail.value?.frozen === true &&
    detail.value.waitingAction === 'RETURN_TO_ACTIVE_VIDEO_TASK' &&
    !!detail.value.waitingActionTaskId
)
const frozenHint = computed(() =>
  detail.value?.waitingAction === 'RETURN_TO_ACTIVE_VIDEO_TASK'
    ? `等待动作：返回当前视频任务（${getNodeLabel(detail.value.waitingActionNodeCode) || detail.value.waitingActionNodeCode || '节点待确认'}）`
    : `等待动作：${detail.value?.waitingAction ?? '-'}`
)
/** 搭配方案输出 + 整改态：需选路线（四选一），路线由后端透传给 BPMN 网关 */
const isReworkRouteNode = computed(
  () => detail.value?.nodeCode === 'STYLING_PLAN_OUTPUT' && detail.value?.pageReworkMode === true
)
/** 页面制作分发：整改态存在时只读展示整改来源与路线 */
const showReworkSource = computed(
  () => detail.value?.nodeCode === 'PAGE_PRODUCTION_ASSIGN' && detail.value?.pageReworkMode === true
)
const reworkSourceHint = computed(
  () =>
    `整改来源：页面制作/上新驳回至搭配方案输出；当前路线：${
      getPageReworkRouteLabel(detail.value?.pageReworkRoute) || '-'
    }`
)

/** 发起支线：仅主线允许节点 + 权限（支线自身不可再发起支线） */
const canTriggerBranch = computed(
  () =>
    !!detail.value &&
    detail.value.branchType !== 'MANUAL_PAGE_BRANCH' &&
    MANUAL_BRANCH_ALLOWED_NODES.includes(detail.value.nodeCode) &&
    checkPermi(['flymoo:launch-process:trigger-manual-branch'])
)
/** 补拍：仅两个 AI 图片生成节点 + 权限 */
const canTriggerReshoot = computed(
  () =>
    !!detail.value &&
    RESHOOT_NODES.includes(detail.value.nodeCode) &&
    checkPermi(['flymoo:launch-process:trigger-reshoot'])
)
/** 终止：任意节点，仅权限控制 */
const canTerminate = computed(
  () => !!detail.value && checkPermi(['flymoo:launch-process:terminate'])
)
const manualBranchFormRef = ref()
const reshootFormRef = ref()
const aiGenerationDialogRef = ref<InstanceType<typeof AiGenerationDialog>>()
const openAiGeneration = () => {
  if (!detail.value) return
  aiGenerationDialogRef.value?.open({
    processId: detail.value.processId,
    nodeCode: detail.value.nodeCode
  })
}
const returnToVideoTask = async () => {
  const taskId = detail.value?.waitingActionTaskId
  if (!taskId) return
  await open(taskId)
}
const openManualBranch = () => {
  if (!detail.value) return
  manualBranchFormRef.value?.open(detail.value.processId, detail.value.taskId)
}
const openReshoot = () => {
  if (!detail.value) return
  reshootFormRef.value?.open(detail.value.processId, detail.value.taskId)
}
/** 终止二次确认：必须输入非空原因，确认后写三要素并触发 B3 事件子流程 */
const terminateProcess = async () => {
  if (!detail.value) return
  let reason: string
  try {
    const { value } = await ElMessageBox.prompt(
      '终止后流程将结束且不可恢复，请输入终止原因',
      '终止上新流程',
      {
        confirmButtonText: '确认终止',
        cancelButtonText: '取消',
        type: 'warning',
        inputPlaceholder: '终止原因（必填）',
        inputValidator: (v) => (!!v && v.trim().length > 0) || '终止原因不能为空'
      }
    )
    reason = value
  } catch {
    return
  }
  await terminateLaunchProcess({
    id: detail.value.processId,
    terminationReason: reason.trim()
  })
  message.success('流程已终止')
  dialogVisible.value = false
  emit('success')
}

const resetState = () => {
  detail.value = undefined
  decision.value = ''
  comment.value = ''
  pageReworkRoute.value = ''
  formSections.value = []
  formOption.value = {}
  planForm.value = { planStartTime: undefined, planEndTime: undefined, planDuration: 0 }
}

/** 加载当前节点计划（按 nodeCode 过滤流程计划列表） */
const loadPlan = async (processId: number, nodeCode: string) => {
  const plans = await getNodePlanList(processId)
  const plan = plans.find((item) => item.nodeCode === nodeCode)
  planForm.value = {
    planStartTime: plan?.planStartTime,
    planEndTime: plan?.planEndTime,
    planDuration: plan?.planDuration ?? 0
  }
}

const savePlan = async () => {
  if (!detail.value) return
  planSaving.value = true
  try {
    await saveNodePlan({
      processId: detail.value.processId,
      plans: [
        {
          nodeCode: detail.value.nodeCode,
          planStartTime: planForm.value.planStartTime,
          planEndTime: planForm.value.planEndTime,
          planDuration: planForm.value.planDuration
        }
      ]
    })
    message.success('计划保存成功')
    await loadPlan(detail.value.processId, detail.value.nodeCode)
  } finally {
    planSaving.value = false
  }
}

/** 递归收集配置了 outputCode 的组件规则（含布局组件 children） */
const collectOutputRules = (rules: OutputFieldRule[], result: OutputFieldRule[] = []) => {
  rules.forEach((rule) => {
    if (!rule || typeof rule !== 'object') return
    if (rule.props?.outputCode && rule.field) {
      result.push(rule)
    }
    if (Array.isArray(rule.children)) {
      collectOutputRules(rule.children, result)
    }
  })
  return result
}

/** 数据引用组件需当前流程 ID 才能解析上游输出；表单种子不携带 processId，打开时统一注入 */
const injectReferenceProcessId = (rules: OutputFieldRule[], processId: number) => {
  rules.forEach((rule) => {
    if (!rule || typeof rule !== 'object') return
    if (rule.type === 'DataReference' && rule.props) {
      rule.props.processId = processId
    }
    if (Array.isArray(rule.children)) {
      injectReferenceProcessId(rule.children, processId)
    }
  })
}

/** 上传组件值为 URL（单图 string / 多图 string[]），统一转为 ImageAsset[] */
const toImageAssets = (value: unknown): ImageAsset[] => {
  const list = Array.isArray(value) ? value : value ? [value] : []
  return list
    .filter((url): url is string => typeof url === 'string' && url.length > 0)
    .map((url) => ({ url, name: url.substring(url.lastIndexOf('/') + 1) }))
}

/** 递归收集规则字段名（含布局组件 children） */
const collectFieldNames = (rules: OutputFieldRule[], result: string[] = []) => {
  rules.forEach((rule) => {
    if (!rule || typeof rule !== 'object') return
    if (rule.field && !result.includes(rule.field)) {
      result.push(rule.field)
    }
    if (Array.isArray(rule.children)) {
      collectFieldNames(rule.children, result)
    }
  })
  return result
}

/** 提交时汇总各分组的表单值 */
const collectFormValues = (): Record<string, unknown> => {
  const merged: Record<string, unknown> = {}
  formSections.value.forEach((section) => Object.assign(merged, section.value))
  return merged
}

const allOutputRules = (): OutputFieldRule[] =>
  formSections.value.flatMap((section) => collectOutputRules(section.rule))

/** 提交时汇总组件输出：流程级 styleId=0，未配置 outputCode 的组件跳过 */
const collectOutputs = (): NodeOutputItemVO[] => {
  const values = collectFormValues()
  return allOutputRules().map((rule) => {
    const dataType = rule.props?.dataType || 'ImageAsset[]'
    const value = values[rule.field!]
    return {
      styleId: 0,
      outputCode: rule.props!.outputCode!,
      dataType,
      content:
        dataType === 'Text'
          ? value == null
            ? ''
            : String(value).trim()
          : toImageAssets(value)
    }
  })
}

/** 重新打开时把已保存输出回显到对应组件（兼容 ImageAsset[] 与 Text） */
const echoOutputs = (outputs: NodeOutputItemVO[]) => {
  if (!outputs.length) return
  formSections.value.forEach((section) => {
    collectOutputRules(section.rule).forEach((rule) => {
      const saved = outputs.find(
        (item) => item.outputCode === rule.props?.outputCode && (item.styleId ?? 0) === 0
      )
      if (!saved || !rule.field) return
      const dataType = rule.props?.dataType || saved.dataType || 'ImageAsset[]'
      if (dataType === 'Text') {
        section.api?.setValue(rule.field, saved.content == null ? '' : String(saved.content))
        return
      }
      const urls = (Array.isArray(saved.content) ? saved.content : [])
        .map((asset) => (asset as ImageAsset)?.url)
        .filter((url): url is string => typeof url === 'string' && url.length > 0)
      section.api?.setValue(
        rule.field,
        rule.type === 'UploadImg' ? (urls[0] ?? '') : urls
      )
    })
  })
}

const open = async (taskId: string) => {
  dialogVisible.value = true
  loading.value = true
  resetState()
  try {
    const data = await getLaunchTask(taskId)
    detail.value = data
    decision.value = data.allowedDecisions?.[0] ?? ''
    await loadPlan(data.processId, data.nodeCode)
    if (data.formId) {
      const form: FormVO = await getForm(data.formId)
      const rules = decodeFields(form.fields) as OutputFieldRule[]
      formOption.value = decodeConf(form.conf) as unknown as Record<string, unknown>
      const grouped = new Map<string, OutputFieldRule[]>()
      rules.forEach((rule) => {
        const group = rule.formGroup || '__default__'
        if (!grouped.has(group)) grouped.set(group, [])
        grouped.get(group)!.push(rule)
      })
      const saved = (data.formData ?? {}) as Record<string, unknown>
      formSections.value = Array.from(grouped.entries()).map(([key, sectionRules]) => {
        injectReferenceProcessId(sectionRules, data.processId)
        const value: Record<string, unknown> = {}
        collectFieldNames(sectionRules).forEach((field) => {
          if (saved[field] !== undefined) value[field] = saved[field]
        })
        return {
          key,
          title: key === '__default__' ? '' : key,
          rule: sectionRules,
          value
        }
      })
      await nextTick()
      formSections.value.forEach((section) => section.api?.btn.show(false))
      echoOutputs(data.outputs ?? [])
    }
  } finally {
    loading.value = false
  }
}
defineExpose({ open })

const emit = defineEmits(['success'])
const onCountersignSuccess = () => {
  dialogVisible.value = false
  emit('success')
}
const submit = async () => {
  if (!detail.value) return
  if (!decision.value) {
    message.warning('请选择决定')
    return
  }
  if (isReworkRouteNode.value && !pageReworkRoute.value) {
    message.warning('请选择整改路线')
    return
  }
  let formData: Record<string, unknown> | undefined
  let outputs: NodeOutputItemVO[] | undefined
  if (formSections.value.length) {
    try {
      for (const section of formSections.value) {
        if (section.rule.length) {
          await section.api?.validate()
        }
      }
    } catch {
      return
    }
    formData = collectFormValues()
    const collected = collectOutputs()
    outputs = collected.length ? collected : undefined
  }
  submitting.value = true
  try {
    await completeLaunchTask({
      taskId: detail.value.taskId,
      decision: decision.value,
      comment: comment.value,
      formData,
      outputs,
      pageReworkRoute: isReworkRouteNode.value ? pageReworkRoute.value : undefined
    })
    message.success('办理成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    submitting.value = false
  }
}
</script>
