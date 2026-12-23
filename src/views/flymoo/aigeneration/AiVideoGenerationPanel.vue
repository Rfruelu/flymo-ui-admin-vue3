<template>
  <ContentWrap title="AI 视频生成">
    <el-form label-width="90px">
      <el-form-item label="生成模型" required>
        <el-select
          v-model="form.modelId"
          placeholder="请选择视频模型（火山方舟 Seedance）"
          class="!w-320px"
          :loading="modelLoading"
        >
          <el-option
            v-for="item in models"
            :key="item.id"
            :label="`${item.name}（${item.model}）`"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="比例" required>
        <el-select v-model="form.ratio" class="!w-160px" :loading="capabilityLoading">
          <el-option v-for="item in ratioOptions" :key="item" :label="item" :value="item" />
        </el-select>
      </el-form-item>
      <el-form-item label="时长" required>
        <el-select v-model="form.durationSeconds" class="!w-160px">
          <el-option
            v-for="item in AI_GEN_VIDEO_DURATIONS"
            :key="item"
            :label="`${item} 秒`"
            :value="item"
          />
        </el-select>
      </el-form-item>
      <el-form-item v-if="supportsAudio" label="生成音频">
        <el-switch v-model="form.audioEnabled" />
        <span class="ml-8px text-12px text-gray-400">开启后视频带声音（Seedance generate_audio）</span>
      </el-form-item>
      <el-form-item v-if="negativePromptEnabled" label="负面词">
        <el-input
          v-model="form.negativePrompt"
          type="textarea"
          :rows="2"
          maxlength="500"
          show-word-limit
          placeholder="可选，矩阵已核实支持的反向提示词（≤500 字符）"
          class="!w-420px"
        />
      </el-form-item>
      <el-form-item v-if="seedEnabled" label="随机种子">
        <el-input-number
          v-model="form.seed"
          :min="0"
          :max="2147483647"
          :controls="false"
          placeholder="可选，留空随机"
        />
        <span class="ml-8px text-12px text-gray-400">范围 0 ~ 2147483647</span>
      </el-form-item>
      <el-form-item label="提示词" required>
        <div class="w-full">
          <div class="mb-8px flex items-center gap-8px">
            <el-radio-group v-model="promptSource">
              <el-radio-button value="library">选用提示词</el-radio-button>
              <el-radio-button value="manual">手填</el-radio-button>
            </el-radio-group>
            <el-button
              size="small"
              v-hasPermi="['flymoo:ai-generation:create']"
              @click="promptAssistVisible = true"
            >
              <Icon icon="ep:magic-stick" class="mr-5px" />AI 辅助扩写
            </el-button>
          </div>
          <el-select
            v-if="promptSource === 'library'"
            v-model="form.promptId"
            placeholder="请选择提示词模板版本"
            class="!w-420px"
            filterable
          >
            <el-option
              v-for="item in prompts"
              :key="item.id"
              :label="promptOptionLabel(item)"
              :value="item.id!"
            />
          </el-select>
          <el-input
            v-else
            v-model="form.prompt"
            type="textarea"
            :rows="3"
            maxlength="2000"
            show-word-limit
            placeholder="请输入视频提示词"
            class="!w-420px"
          />
          <div v-if="promptSource === 'library' && selectedPrompt" class="mt-5px w-480px">
            <div class="text-12px text-gray-400">
              <el-tag size="small" class="mr-5px">
                {{ selectedPrompt.templateCode || `TPL${selectedPrompt.id}` }} v{{ selectedPrompt.version ?? 1 }}
              </el-tag>
              {{ selectedPrompt.userPrompt || selectedPrompt.systemPrompt || '（无提示词内容）' }}
            </div>
            <div v-if="selectedPrompt.negativePrompt" class="mt-2px text-12px text-gray-400">
              负面词：{{ selectedPrompt.negativePrompt }}
            </div>
            <div v-if="selectedPrompt.variables?.length" class="mt-8px flex flex-col gap-6px">
              <div v-for="v in selectedPrompt.variables" :key="v.name" class="flex items-center gap-8px">
                <span class="w-100px shrink-0 text-right text-13px">
                  <span v-if="v.required" class="text-red-500">*</span>{{ v.label || v.name }}
                </span>
                <el-input
                  v-model="form.promptVariables[v.name]"
                  :placeholder="
                    requirementVariables[v.name]
                      ? `需求单：${requirementVariables[v.name]}`
                      : v.defaultValue
                        ? `默认：${v.defaultValue}`
                        : v.required
                          ? '必填'
                          : '选填'
                  "
                />
              </div>
            </div>
          </div>
        </div>
      </el-form-item>
      <el-form-item label="批量矩阵">
        <AiGenerationMatrixEditor v-model="matrixConfig" :ratio-options="ratioOptions" />
      </el-form-item>
      <el-form-item label="参考素材">
        <div class="w-full">
          <div class="flex flex-wrap items-center gap-5px">
            <div
              v-for="item in refItems"
              :key="item.materialId"
              class="flex items-center gap-4px rounded-4px border border-solid border-gray-200 px-6px py-2px"
            >
              <el-select v-model="item.role" size="small" class="!w-130px">
                <el-option
                  v-for="role in imageRefRoles"
                  :key="role.role"
                  :label="roleLabel(role)"
                  :value="role.role"
                  :disabled="isRoleFull(item, role)"
                />
              </el-select>
              <el-tag closable size="small" @close="removeRefMaterial(item.materialId)">
                {{ refMaterialLabel(item.materialId) }}
              </el-tag>
            </div>
            <el-button v-if="refsSupported" size="small" @click="openPicker">
              <Icon icon="ep:picture" class="mr-5px" />选择图片
            </el-button>
          </div>
          <div v-if="refsSupported" class="mt-5px text-12px text-gray-400">
            从 006 素材库选择图片并按能力矩阵指定角色；当前模型最多 {{ maxRefCount }} 张。
          </div>
          <div v-else class="mt-5px text-12px text-gray-400">
            当前模型未开放参考素材输入，保持文生视频。
          </div>
        </div>
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          :loading="creating"
          v-hasPermi="['flymoo:ai-generation:create']"
          @click="handleGenerate"
        >
          <Icon icon="ep:magic-stick" class="mr-5px" />预览生成计划
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <ContentWrap v-if="currentPlan" title="生成计划" class="mt-12px">
    <AiGenerationPlanPanel
      :plan="currentPlan"
      mode="execution"
      @update:plan="currentPlan = $event"
      @changed="handlePlanChanged"
      @view-task="loadTask"
      @snapshot="openSnapshot"
    />
  </ContentWrap>

  <ContentWrap v-if="currentTask" title="生成结果" class="mt-12px">
    <div class="mb-10px flex flex-wrap items-center gap-10px">
      <el-tag :type="getAiGenStatusTag(currentTask.status)">
        {{ getAiGenStatusLabel(currentTask.status) }}
      </el-tag>
      <span class="text-13px text-gray-500">任务 #{{ currentTask.id }}</span>
      <el-text v-if="polling" type="info" size="small">每 3 秒自动刷新…</el-text>
      <div class="flex-1"></div>
      <el-button size="small" @click="openSnapshot(currentTask.id)">
        <Icon icon="ep:document" class="mr-5px" />查看快照
      </el-button>
      <el-button
        v-if="!isAiGenTerminalStatus(currentTask.status)"
        size="small"
        :loading="refreshing"
        v-hasPermi="['flymoo:ai-generation:query']"
        @click="handleRefresh"
      >
        <Icon icon="ep:refresh" class="mr-5px" />刷新状态
      </el-button>
      <el-button
        v-if="
          currentTask.status === AI_GEN_STATUS_FAILED ||
          currentTask.status === AI_GEN_STATUS_OUTCOME_UNKNOWN
        "
        :type="currentTask.status === AI_GEN_STATUS_OUTCOME_UNKNOWN ? 'danger' : 'primary'"
        size="small"
        v-hasPermi="['flymoo:ai-generation:update']"
        @click="handleRetry"
      >
        <Icon icon="ep:refresh-right" class="mr-5px" />
        {{ currentTask.status === AI_GEN_STATUS_OUTCOME_UNKNOWN ? '确认重试' : '重 试' }}
      </el-button>
      <el-button
        v-if="
          currentTask.status === AI_GEN_STATUS_PENDING ||
          currentTask.status === AI_GEN_STATUS_RUNNING
        "
        size="small"
        v-hasPermi="['flymoo:ai-generation:cancel']"
        @click="handleCancel"
      >
        取 消
      </el-button>
    </div>

    <el-alert
      v-if="currentTask.status === AI_GEN_STATUS_FAILED"
      type="error"
      :closable="false"
      show-icon
      :title="currentTask.errorMsg || '生成失败'"
      class="mb-10px"
    />
    <el-alert
      v-else-if="currentTask.status === AI_GEN_STATUS_OUTCOME_UNKNOWN"
      type="warning"
      :closable="false"
      show-icon
      title="付费调用结果未知：可能已产生费用，系统不会自动重试"
      :description="currentTask.errorMsg || '请核对调用快照与账单后，确认可能重复计费并填写原因方可人工重试。'"
      class="mb-10px"
    />
    <el-alert
      v-else-if="currentTask.status === AI_GEN_STATUS_CANCELED"
      type="info"
      :closable="false"
      show-icon
      title="任务已取消"
      class="mb-10px"
    />
    <el-alert
      v-else-if="currentTask.status === AI_GEN_STATUS_PENDING"
      type="info"
      :closable="false"
      show-icon
      title="任务排队中，等待后台线程池提交至火山方舟…"
      class="mb-10px"
    />
    <el-alert
      v-else-if="currentTask.status === AI_GEN_STATUS_RUNNING"
      type="info"
      :closable="false"
      show-icon
      title="视频生成中，后台按退避节奏轮询（30 秒起步，上限 5 分钟，总超时 30 分钟）；可点击「刷新状态」立即查询一次。"
      class="mb-10px"
    />

    <template v-if="currentTask.status === AI_GEN_STATUS_SUCCEEDED">
      <div class="flex flex-wrap gap-10px">
        <div v-for="item in gallery" :key="item.id" class="w-260px">
          <video
            v-if="item.url"
            :src="item.url"
            controls
            preload="metadata"
            class="w-260px rounded-4px bg-black"
          />
          <div
            v-else
            class="flex h-150px w-260px items-center justify-center bg-gray-100 text-12px text-gray-400"
          >
            素材不存在
          </div>
          <div class="mt-5px truncate text-12px">{{ item.name || `素材#${item.id}` }}</div>
        </div>
        <el-empty v-if="gallery.length === 0" description="暂无结果素材" :image-size="60" />
      </div>
    </template>

    <div class="mt-10px text-12px text-gray-400">
      参数：{{ currentTask.params?.ratio }} / {{ currentTask.params?.durationSeconds }} 秒 /
      {{ currentTask.params?.audioEnabled ? '有声' : '静音' }} · 创建时间：{{ formatDate(currentTask.createTime) }}
    </div>
  </ContentWrap>

  <Dialog v-model="pickerVisible" title="选择参考素材图片" width="820">
    <el-form :inline="true" class="-mb-15px">
      <el-form-item label="分类">
        <el-select
          v-model="pickerQuery.categoryId"
          placeholder="全部分类"
          clearable
          class="!w-180px"
          @change="handlePickerQuery"
        >
          <el-option
            v-for="item in categories"
            :key="item.id"
            :label="item.name"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="名称">
        <el-input
          v-model="pickerQuery.name"
          placeholder="请输入名称"
          clearable
          class="!w-180px"
          @keyup.enter="handlePickerQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handlePickerQuery"><Icon icon="ep:search" class="mr-5px" />搜索</el-button>
      </el-form-item>
    </el-form>
    <div v-loading="pickerLoading" class="mt-15px">
      <el-row :gutter="12">
        <el-col v-for="item in pickerList" :key="item.id" :span="6" class="mb-12px">
          <div
            class="cursor-pointer rounded-4px border-2px border-solid p-5px"
            :class="isPickerSelected(item.id) ? 'border-blue-500' : 'border-transparent'"
            @click="togglePicker(item.id)"
          >
            <div class="relative">
              <el-image :src="item.fileUrl" fit="cover" class="h-120px w-full" />
              <div
                v-if="isPickerSelected(item.id)"
                class="absolute right-2px top-2px rounded-full bg-blue-500 p-2px text-white"
              >
                <Icon icon="ep:check" :size="12" />
              </div>
            </div>
            <div class="mt-5px truncate text-12px">{{ item.name }}</div>
          </div>
        </el-col>
      </el-row>
      <el-empty v-if="!pickerLoading && pickerList.length === 0" description="暂无素材" :image-size="60" />
      <Pagination
        v-model:page="pickerQuery.pageNo"
        v-model:limit="pickerQuery.pageSize"
        :total="pickerTotal"
        @pagination="loadPickerList"
      />
    </div>
    <template #footer>
      <span class="mr-10px text-13px text-gray-500">
        已选 {{ pickerSelected.length }} / {{ maxRefCount }} 张
      </span>
      <el-button @click="pickerVisible = false">取 消</el-button>
      <el-button type="primary" @click="confirmPicker">确 定</el-button>
    </template>
  </Dialog>

  <Dialog v-model="planDialogVisible" title="确认生成计划" width="920" destroy-on-close>
    <AiGenerationPlanPanel
      v-if="previewPlan"
      :plan="previewPlan"
      mode="approval"
      @update:plan="previewPlan = $event"
      @approved="handlePlanApproved"
      @canceled="handlePlanCanceled"
    />
    <template #footer>
      <el-button @click="planDialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>

  <AiRetryConfirmDialog
    v-model="retryDialogVisible"
    mode="unknown"
    :loading="retrying"
    @confirm="handleRetryConfirm"
  />

  <AiGenerationCallDrawer v-model="snapshotVisible" :task-id="snapshotTaskId" />

  <PromptAssistDialog
    v-model="promptAssistVisible"
    :original-prompt="currentPromptText"
    @apply="handleAssistApply"
  />
</template>

<script setup lang="ts">
import * as AiGenerationApi from '@/api/flymoo/aiGeneration'
import * as MaterialApi from '@/api/flymoo/material'
import * as MaterialCategoryApi from '@/api/flymoo/materialCategory'
import * as PromptApi from '@/api/flymoo/prompt'
import { getRequirementVariables } from '@/api/flymoo/launchTask'
import { ModelApi } from '@/api/ai/model/model'
import { AiModelTypeEnum } from '@/utils/aiConstants'
import { CommonStatusEnum } from '@/utils/constants'
import { generateUUID } from '@/utils'
import { ElMessageBox } from 'element-plus'
import { formatDate } from '@/utils/formatTime'
import { MATERIAL_TYPE_IMAGE } from '../material/constants'
import AiGenerationPlanPanel from './AiGenerationPlanPanel.vue'
import AiGenerationMatrixEditor from './AiGenerationMatrixEditor.vue'
import AiRetryConfirmDialog from './AiRetryConfirmDialog.vue'
import AiGenerationCallDrawer from './AiGenerationCallDrawer.vue'
import PromptAssistDialog from './PromptAssistDialog.vue'
import {
  AI_GEN_IMAGE_REF_ROLES,
  AI_GEN_POLL_INTERVAL_MS,
  AI_GEN_RATIO_OPTIONS,
  AI_GEN_STATUS_CANCELED,
  AI_GEN_STATUS_FAILED,
  AI_GEN_STATUS_OUTCOME_UNKNOWN,
  AI_GEN_STATUS_PENDING,
  AI_GEN_STATUS_RUNNING,
  AI_GEN_STATUS_SUCCEEDED,
  AI_GEN_TYPE_VIDEO,
  AI_GEN_VIDEO_DURATIONS,
  AI_GEN_VIDEO_MAX_REFS,
  AI_GEN_VIDEO_PLATFORMS,
  getAiGenRefRoleLabel,
  getAiGenStatusLabel,
  getAiGenStatusTag,
  isAiGenTerminalStatus,
  normalizeAiGenerationMatrix
} from './constants'

defineOptions({ name: 'FlymooAiVideoGenerationPanel' })

const props = withDefaults(
  defineProps<{
    processId: number
    nodeCode: string
    styleId?: number
  }>(),
  { styleId: 0 }
)
const emit = defineEmits<{ created: [taskId: number]; changed: [] }>()

const message = useMessage()

interface AiModelSimpleVO {
  id: number
  name: string
  model: string
  platform: string
}

interface GalleryItem {
  id: number
  url?: string
  name?: string
}

const modelLoading = ref(false)
const models = ref<AiModelSimpleVO[]>([])
const prompts = ref<PromptApi.PromptVO[]>([])
const categories = ref<MaterialCategoryApi.MaterialCategoryRespVO[]>([])
const requirementVariables = ref<Record<string, string>>({})

const form = reactive({
  modelId: undefined as number | undefined,
  ratio: '16:9',
  durationSeconds: 5 as number,
  audioEnabled: false,
  negativePrompt: '',
  seed: undefined as number | undefined,
  promptId: undefined as number | undefined,
  prompt: '',
  promptVariables: {} as Record<string, string>
})
const promptSource = ref<'library' | 'manual'>('library')
const matrixConfig = ref<AiGenerationApi.AiGenerationPlanMatrixVO>()
const promptAssistVisible = ref(false)
const selectedPrompt = computed(() => prompts.value.find((item) => item.id === form.promptId))
const currentPromptText = computed(() =>
  promptSource.value === 'manual'
    ? form.prompt.trim()
    : selectedPrompt.value?.userPrompt || selectedPrompt.value?.systemPrompt || ''
)
const handleAssistApply = async (prompt: string) => {
  const existing = form.prompt.trim()
  if (existing && existing !== prompt) {
    try {
      await ElMessageBox.confirm(
        '当前手填提示词已有内容，是否用 AI 扩写建议覆盖？覆盖后仍可继续手动编辑。',
        '覆盖确认',
        { type: 'warning', confirmButtonText: '覆盖', cancelButtonText: '取消' }
      )
    } catch {
      return
    }
  }
  form.prompt = prompt
  promptSource.value = 'manual'
  message.success('已填入 AI 扩写建议，请确认后再提交生成')
}
const promptOptionLabel = (item: PromptApi.PromptVO) =>
  `${item.name}（${item.templateCode || `TPL${item.id}`} v${item.version ?? 1}）`
const applyRequirementDefaults = (keepExisting = false) => {
  const next: Record<string, string> = keepExisting ? { ...form.promptVariables } : {}
  for (const v of selectedPrompt.value?.variables ?? []) {
    if (next[v.name]?.trim()) continue
    const fromRequirement = requirementVariables.value[v.name]?.trim()
    if (fromRequirement) next[v.name] = fromRequirement
  }
  form.promptVariables = next
}
watch(
  () => form.promptId,
  () => {
    form.promptVariables = {}
    applyRequirementDefaults()
  }
)
watch(requirementVariables, () => applyRequirementDefaults(true))
const missingRequiredVariables = () =>
  (selectedPrompt.value?.variables ?? [])
    .filter(
      (v) =>
        v.required &&
        !form.promptVariables[v.name]?.trim() &&
        !v.defaultValue?.trim()
    )
    .map((v) => v.label || v.name)
const buildPromptVariables = () => {
  const out: Record<string, string> = {}
  for (const v of selectedPrompt.value?.variables ?? []) {
    const value = form.promptVariables[v.name]?.trim()
    if (value) out[v.name] = value
  }
  return Object.keys(out).length > 0 ? out : undefined
}

const capability = ref<AiGenerationApi.AiGenerationCapabilityVO>()
const capabilityLoading = ref(false)
const selectedModel = computed(() => models.value.find((item) => item.id === form.modelId))
const negativePromptEnabled = computed(() => !!capability.value?.negativePromptEnabled)
const seedEnabled = computed(() => !!capability.value?.seedEnabled)
const supportsAudio = computed(() => selectedModel.value?.platform === 'DouBao')
const imageRefRoles = computed(() =>
  (capability.value?.refRoles ?? []).filter((item) =>
    (AI_GEN_IMAGE_REF_ROLES as readonly string[]).includes(item.role)
  )
)
const refsSupported = computed(() => imageRefRoles.value.length > 0)
const maxRefCount = computed(() => {
  if (imageRefRoles.value.length === 0) return 0
  return imageRefRoles.value.reduce((sum, item) => sum + Math.max(item.maxCount ?? 1, 0), 0)
})
const isSeedance25 = computed(() =>
  /^(doubao-)?seedance-2[-.]5/i.test(selectedModel.value?.model ?? '')
)
const seedance25FirstLastRoute = computed(() => {
  if (!isSeedance25.value || refItems.value.length === 0) return false
  const roles = refItems.value.map((item) => item.role)
  if (roles.length === 1 && roles[0] === 'first_frame') return true
  return roles.length === 2 && roles.includes('first_frame') && roles.includes('last_frame')
})
const ratioOptions = computed(() => {
  if (seedance25FirstLastRoute.value) return ['adaptive']
  const ratios = capability.value?.ratios ?? []
  return ratios.length > 0 ? ratios : [...AI_GEN_RATIO_OPTIONS]
})
const roleLabel = (role: { role?: string }) => getAiGenRefRoleLabel(role.role)

interface RefItem {
  materialId: number
  role: string
}
const refItems = ref<RefItem[]>([])
watch(
  ratioOptions,
  (options) => {
    if (options.length > 0 && !options.includes(form.ratio)) form.ratio = options[0]
  },
  { immediate: true }
)
const refMaterialIds = computed(() => refItems.value.map((item) => item.materialId))
const refMaterialNames = reactive<Record<number, string>>({})

const isRoleFull = (target: RefItem, role: AiGenerationApi.AiGenerationRefRoleVO) => {
  const used = refItems.value.filter(
    (item) => item.role === role.role && item.materialId !== target.materialId
  ).length
  return used >= Math.max(role.maxCount ?? 1, 1)
}

const defaultRoleForNew = (counts: Record<string, number>, forceReference: boolean) => {
  const roles = imageRefRoles.value
  if (roles.length === 0) return ''
  if (forceReference && roles.some((item) => item.role === 'reference_image')) {
    counts.reference_image = (counts.reference_image ?? 0) + 1
    return 'reference_image'
  }
  const preferred = ['first_frame', 'last_frame', 'reference_image']
  for (const role of preferred) {
    const meta = roles.find((item) => item.role === role)
    if (meta && (counts[role] ?? 0) < Math.max(meta.maxCount ?? 1, 1)) {
      counts[role] = (counts[role] ?? 0) + 1
      return role
    }
  }
  const fallback = roles[0]
  counts[fallback.role] = (counts[fallback.role] ?? 0) + 1
  return fallback.role
}

const normalizeRefItems = () => {
  if (imageRefRoles.value.length === 0) {
    refItems.value = []
    return
  }
  const validRoles = new Set(imageRefRoles.value.map((item) => item.role))
  const forceReference = refItems.value.length > 2 && validRoles.has('reference_image')
  const counts: Record<string, number> = {}
  refItems.value = refItems.value.map((item) => {
    const role = forceReference
      ? 'reference_image'
      : validRoles.has(item.role)
        ? item.role
        : defaultRoleForNew(counts, false)
    counts[role] = (counts[role] ?? 0) + 1
    return { ...item, role }
  })
}

const loadCapability = async () => {
  if (!form.modelId) {
    capability.value = undefined
    return
  }
  capabilityLoading.value = true
  try {
    capability.value = await AiGenerationApi.getAiGenerationCapability(form.modelId)
  } catch {
    capability.value = undefined
  } finally {
    capabilityLoading.value = false
  }
  normalizeRefItems()
}

watch(() => form.modelId, loadCapability)

const creating = ref(false)
const refreshing = ref(false)
const previewPlan = ref<AiGenerationApi.AiGenerationPlanRespVO>()
const planDialogVisible = ref(false)
const currentPlan = ref<AiGenerationApi.AiGenerationPlanRespVO>()
const retryDialogVisible = ref(false)
const retrying = ref(false)
const snapshotVisible = ref(false)
const snapshotTaskId = ref(0)
const currentTask = ref<AiGenerationApi.AiGenerationRespVO>()
const resultItems = ref<GalleryItem[]>([])
const gallery = computed(() => resultItems.value)

const polling = ref(false)
let pollTimer: number | undefined
let pollFailures = 0
const materialCache = new Map<number, MaterialApi.MaterialRespVO>()

const stopPolling = () => {
  if (pollTimer !== undefined) {
    window.clearInterval(pollTimer)
    pollTimer = undefined
  }
  polling.value = false
}

const applyTask = async (task: AiGenerationApi.AiGenerationRespVO) => {
  currentTask.value = task
  if (task.status === AI_GEN_STATUS_SUCCEEDED) {
    resultItems.value = await resolveMaterials(task.resultMaterialIds ?? [])
  } else {
    resultItems.value = []
  }
}

const startPolling = (id: number) => {
  stopPolling()
  polling.value = true
  pollFailures = 0
  pollTimer = window.setInterval(async () => {
    try {
      const task = await AiGenerationApi.getAiGeneration(id)
      pollFailures = 0
      await applyTask(task)
      if (isAiGenTerminalStatus(task.status)) stopPolling()
    } catch {
      // 连续失败 3 次停止轮询，避免接口异常时无限重试
      if (++pollFailures >= 3) stopPolling()
    }
  }, AI_GEN_POLL_INTERVAL_MS)
}

const loadTask = async (id: number) => {
  stopPolling()
  const task = await AiGenerationApi.getAiGeneration(id)
  await applyTask(task)
  if (!isAiGenTerminalStatus(task.status)) startPolling(id)
}

const refreshIfCurrent = async (id: number) => {
  if (currentTask.value?.id === id) await loadTask(id)
}

// 手动刷新：后端仅对 RUNNING 且已提交的视频任务立即查询一次，不改后台轮询节奏（详设 §7.5）
const handleRefresh = async () => {
  if (!currentTask.value) return
  refreshing.value = true
  try {
    const task = await AiGenerationApi.refreshAiGeneration(currentTask.value.id)
    await applyTask(task)
    if (isAiGenTerminalStatus(task.status)) stopPolling()
    else if (!polling.value) startPolling(task.id)
    emit('changed')
  } finally {
    refreshing.value = false
  }
}

// 006 未提供按 id 查询素材接口，分页拉取后按 id 匹配（素材按 id 倒序，新素材通常第一页命中）
const resolveMaterials = async (ids: number[]): Promise<GalleryItem[]> => {
  const missing = ids.filter((id) => !materialCache.has(id))
  if (missing.length > 0) {
    const wanted = new Set(missing)
    for (let pageNo = 1; pageNo <= 20 && wanted.size > 0; pageNo++) {
      const data = await MaterialApi.getMaterialPage({ pageNo, pageSize: 100 })
      for (const item of data.list) {
        if (wanted.has(item.id)) {
          materialCache.set(item.id, item)
          wanted.delete(item.id)
        }
      }
      if (data.list.length < 100) break
    }
  }
  return ids.map((id) => {
    const material = materialCache.get(id)
    return material
      ? { id, url: material.fileUrl, name: material.name }
      : { id, name: `素材#${id}（已删除或不可见）` }
  })
}

const buildParams = (): AiGenerationApi.AiGenParamsVO => {
  const params: AiGenerationApi.AiGenParamsVO = {
    ratio: form.ratio,
    durationSeconds: form.durationSeconds
  }
  if (supportsAudio.value) params.audioEnabled = form.audioEnabled
  if (negativePromptEnabled.value && form.negativePrompt.trim()) {
    params.negativePrompt = form.negativePrompt.trim()
  }
  if (seedEnabled.value && form.seed !== undefined && form.seed !== null) {
    params.seed = form.seed
  }
  if (refItems.value.length > 0) {
    params.refRoles = refItems.value.map((item) => item.role)
  }
  return params
}

const validateRefRoles = () => {
  if (refItems.value.length === 0) return ''
  if (imageRefRoles.value.length === 0) return '当前模型未开放参考素材输入'
  for (const item of refItems.value) {
    if (!item.role) return '请为每张参考素材选择角色'
  }
  for (const role of imageRefRoles.value) {
    const used = refItems.value.filter((item) => item.role === role.role).length
    if (used > Math.max(role.maxCount ?? 1, 1)) {
      return `${roleLabel(role)}最多 ${role.maxCount} 个`
    }
  }
  return ''
}

const handleGenerate = async () => {
  if (!form.modelId) {
    message.error('请选择生成模型')
    return
  }
  if (promptSource.value === 'library' && !form.promptId) {
    message.error('请选择提示词')
    return
  }
  if (promptSource.value === 'library') {
    const missing = missingRequiredVariables()
    if (missing.length > 0) {
      message.error(`缺少必填提示词变量：${missing.join('、')}`)
      return
    }
  }
  if (promptSource.value === 'manual' && !form.prompt.trim()) {
    message.error('请填写提示词')
    return
  }
  const roleError = validateRefRoles()
  if (roleError) {
    message.error(roleError)
    return
  }
  const matrix = normalizeAiGenerationMatrix(matrixConfig.value)
  if (matrixConfig.value?.dimensions?.length && !matrix) {
    message.error('请完善批量矩阵的维度与取值，或关闭批量矩阵')
    return
  }
  creating.value = true
  try {
    previewPlan.value = await AiGenerationApi.previewAiGenerationPlan({
      requestId: generateUUID(),
      processId: props.processId,
      nodeCode: props.nodeCode,
      styleId: props.styleId,
      genType: AI_GEN_TYPE_VIDEO,
      modelId: form.modelId,
      params: buildParams(),
      refMaterialIds: refMaterialIds.value.length > 0 ? [...refMaterialIds.value] : undefined,
      promptId: promptSource.value === 'library' ? form.promptId : undefined,
      promptVariables: promptSource.value === 'library' ? buildPromptVariables() : undefined,
      prompt: promptSource.value === 'manual' ? form.prompt.trim() : undefined,
      matrix
    })
    planDialogVisible.value = true
  } finally {
    creating.value = false
  }
}

const handlePlanApproved = async (plan: AiGenerationApi.AiGenerationPlanRespVO) => {
  currentPlan.value = plan
  planDialogVisible.value = false
  message.success('生成计划已审批，任务已创建')
  const firstTaskId = plan.items?.find((item) => item.taskId && item.taskId > 0)?.taskId ?? 0
  emit('created', firstTaskId)
  emit('changed')
  if (firstTaskId) await loadTask(firstTaskId)
}

const handlePlanCanceled = () => {
  currentPlan.value = undefined
  previewPlan.value = undefined
  planDialogVisible.value = false
  emit('changed')
}

const handlePlanChanged = async () => {
  emit('changed')
  if (currentTask.value) await loadTask(currentTask.value.id)
}

const openSnapshot = (taskId: number) => {
  snapshotTaskId.value = taskId
  snapshotVisible.value = true
}

const retryTask = async (
  task: AiGenerationApi.AiGenerationRespVO,
  options: AiGenerationApi.AiGenerationRetryOptions = {}
) => {
  retrying.value = true
  try {
    await AiGenerationApi.retryAiGeneration(task.id, options)
    message.success('已重新提交生成')
    retryDialogVisible.value = false
    emit('changed')
    await loadTask(task.id)
  } finally {
    retrying.value = false
  }
}

const handleRetry = async () => {
  const task = currentTask.value
  if (!task) return
  if (task.status === AI_GEN_STATUS_OUTCOME_UNKNOWN) {
    retryDialogVisible.value = true
    return
  }
  await retryTask(task)
}

const handleRetryConfirm = async (payload: {
  confirmedUnknownBilling?: boolean
  confirmReason?: string
}) => {
  if (!currentTask.value) return
  await retryTask(currentTask.value, payload)
}

const handleCancel = async () => {
  if (!currentTask.value) return
  try {
    await message.confirm('确认取消该生成任务吗？')
  } catch {
    return
  }
  await AiGenerationApi.cancelAiGeneration(currentTask.value.id)
  message.success('任务已取消')
  emit('changed')
  await loadTask(currentTask.value.id)
}

const pickerVisible = ref(false)
const pickerLoading = ref(false)
const pickerList = ref<MaterialApi.MaterialRespVO[]>([])
const pickerTotal = ref(0)
const pickerQuery = reactive({
  pageNo: 1,
  pageSize: 12,
  name: '',
  categoryId: undefined as number | undefined
})
const pickerSelected = ref<number[]>([])

const loadPickerList = async () => {
  pickerLoading.value = true
  try {
    const data = await MaterialApi.getMaterialPage({
      ...pickerQuery,
      materialType: MATERIAL_TYPE_IMAGE
    })
    pickerList.value = data.list
    pickerTotal.value = data.total
    data.list.forEach((item) => {
      refMaterialNames[item.id] = item.name
    })
  } finally {
    pickerLoading.value = false
  }
}

const handlePickerQuery = () => {
  pickerQuery.pageNo = 1
  loadPickerList()
}

const openPicker = async () => {
  pickerSelected.value = [...refMaterialIds.value]
  pickerVisible.value = true
  await handlePickerQuery()
}

const isPickerSelected = (id: number) => pickerSelected.value.includes(id)

const togglePicker = (id: number) => {
  const index = pickerSelected.value.indexOf(id)
  if (index >= 0) {
    pickerSelected.value.splice(index, 1)
    return
  }
  const limit = Math.max(maxRefCount.value, AI_GEN_VIDEO_MAX_REFS)
  if (pickerSelected.value.length >= limit) {
    message.warning(`当前模型最多选择 ${limit} 张参考素材`)
    return
  }
  pickerSelected.value.push(id)
}

const confirmPicker = () => {
  const existingById = new Map(refItems.value.map((item) => [item.materialId, item]))
  const counts: Record<string, number> = {}
  const forceReference =
    pickerSelected.value.length > 2 &&
    imageRefRoles.value.some((item) => item.role === 'reference_image')
  for (const item of refItems.value) {
    if (pickerSelected.value.includes(item.materialId)) {
      const role = forceReference ? 'reference_image' : item.role
      counts[role] = (counts[role] ?? 0) + 1
    }
  }
  refItems.value = pickerSelected.value.map((materialId) => {
    const existing = existingById.get(materialId)
    if (existing) {
      return {
        materialId,
        role: forceReference ? 'reference_image' : existing.role
      }
    }
    return {
      materialId,
      role: defaultRoleForNew(counts, forceReference)
    }
  })
  pickerVisible.value = false
}

const removeRefMaterial = (id: number) => {
  refItems.value = refItems.value.filter((item) => item.materialId !== id)
}

const refMaterialLabel = (id: number) => refMaterialNames[id] ?? `素材#${id}`

onMounted(async () => {
  modelLoading.value = true
  try {
    // 平台取后端 AiPlatformEnum 枚举值：DouBao=Seedance，TongYi=百炼通义万相
    const [seedanceModels, wanModels, promptPage, categoryList, requirementVars] =
      await Promise.all([
        ModelApi.getModelSimpleList(AiModelTypeEnum.VIDEO, AI_GEN_VIDEO_PLATFORMS[0]),
        ModelApi.getModelSimpleList(AiModelTypeEnum.VIDEO, AI_GEN_VIDEO_PLATFORMS[1]),
        PromptApi.getPromptPage({ pageNo: 1, pageSize: 100, status: CommonStatusEnum.ENABLE }),
        MaterialCategoryApi.getMaterialCategoryList(MATERIAL_TYPE_IMAGE),
        props.processId
          ? getRequirementVariables(props.processId).catch(() => ({}))
          : Promise.resolve({})
      ])
    models.value = [...(seedanceModels as AiModelSimpleVO[]), ...(wanModels as AiModelSimpleVO[])]
    prompts.value = promptPage.list
    categories.value = categoryList
    requirementVariables.value = requirementVars ?? {}
  } finally {
    modelLoading.value = false
  }
  await loadCapability()
})

onBeforeUnmount(stopPolling)

defineExpose({ loadTask, refreshIfCurrent })
</script>
