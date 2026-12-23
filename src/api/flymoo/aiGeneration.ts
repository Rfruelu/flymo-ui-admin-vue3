import request from '@/config/axios'

export interface AiGenParamsVO {
  sizeTier?: string
  ratio?: string
  count?: number
  durationSeconds?: number
  audioEnabled?: boolean
  negativePrompt?: string
  seed?: number
  refRoles?: string[]
  function?: string
  baseImageUrl?: string
  maskImageUrl?: string
  n?: number
  strength?: number
  topScale?: number
  bottomScale?: number
  leftScale?: number
  rightScale?: number
  upscaleFactor?: number
  isSketch?: boolean
}

export interface AiGenerationCreateReqVO {
  requestId: string
  processId: number
  nodeCode: string
  styleId?: number
  genType: number
  modelId: number
  params: AiGenParamsVO
  refMaterialIds?: number[]
  promptId?: number
  prompt?: string
  promptVariables?: Record<string, string>
}

export interface AiGenerationRespVO {
  id: number
  processId: number
  nodeCode: string
  styleId: number
  genType: number
  modelId: number
  params: AiGenParamsVO
  status: number
  resultMaterialIds: number[]
  errorMsg?: string
  requestFingerprint?: string
  planId?: number
  planItemId?: number
  retryConfirmReason?: string
  retryConfirmedAt?: string | number
  promptId?: number
  promptTemplateCode?: string
  promptVersion?: number
  promptVariables?: Record<string, string>
  promptNegativePrompt?: string
  promptSnapshot?: string
  createTime: number
}

export interface AiGenerationCandidateVO {
  id: number
  taskId: number
  processId: number
  nodeCode: string
  styleId: number
  genType: number
  planId?: number
  planItemId?: number
  sourceType: number
  materialId: number
  fileUrl: string
  name?: string
  resolution?: string
  parentCandidateId?: number
  selectStatus: number
  selectedBy?: number
  selectedAt?: string | number
  createTime?: string | number
  originalMaterialIds?: number[]
  generatedMaterialId?: number
  generatedUrl?: string
  refinedMaterialId?: number
  refinedUrl?: string
}

export interface AiGenerationCandidateReqVO {
  taskId: number
  candidateId: number
}

export interface AiGenerationRefineReqVO {
  taskId: number
  materialId: number
}

export interface AiGenerationSizeTierVO {
  tier: string
  longEdge: number
  genLongEdge: number
  upscaleFactor: number
  available: boolean
}

export interface AiGenerationRefRoleVO {
  role: string
  maxCount: number
  providerField?: string
}

export interface AiGenerationCapabilityVO {
  sizeTiers: AiGenerationSizeTierVO[]
  capabilityId?: string
  capabilityKind?: string
  ratios: string[]
  maxCount: number
  upscaleEnabled: boolean
  maxFactor: number
  functions?: string[]
  refRoles?: AiGenerationRefRoleVO[]
  negativePromptEnabled?: boolean
  seedEnabled?: boolean
}

export interface AiGenerationCallVO {
  id: number
  taskId: number
  planId?: number
  planItemId?: number
  attemptNo?: number
  callType?: string
  itemIndex?: number
  idempotencyKey?: string
  requestFingerprint?: string
  status: string
  externalTaskId?: string
  providerPlatform?: string
  providerModel?: string
  sourceUrl?: string
  requestSnapshot?: string
  responseSnapshot?: string
  outputSnapshot?: string
  resultUrls?: string[]
  errorMsg?: string
  createTime?: string | number
}

export interface AiGenerationPlanItemReqVO {
  label?: string
  styleId?: number
  genType?: number
  modelId?: number
  params?: AiGenParamsVO
  refMaterialIds?: number[]
  promptId?: number
  prompt?: string
  promptVariables?: Record<string, string>
}

export interface AiGenerationPlanMatrixValueVO {
  value: string
  label?: string
  prompt?: string
  params?: AiGenParamsVO
}

export interface AiGenerationPlanMatrixDimensionVO {
  dimension: string
  label?: string
  values: AiGenerationPlanMatrixValueVO[]
}

export interface AiGenerationPlanMatrixVO {
  dimensions: AiGenerationPlanMatrixDimensionVO[]
}

export interface AiGenerationPlanCreateReqVO extends AiGenerationCreateReqVO {
  items?: AiGenerationPlanItemReqVO[]
  matrix?: AiGenerationPlanMatrixVO
}

export interface AiGenerationPlanItemRespVO {
  id: number
  planId: number
  itemIndex: number
  label?: string
  styleId?: number
  genType?: number
  modelId?: number
  params?: AiGenParamsVO
  refMaterialIds?: number[]
  promptId?: number
  prompt?: string
  promptSnapshot?: string
  promptTemplateCode?: string
  promptVersion?: number
  promptVariables?: Record<string, string>
  promptNegativePrompt?: string
  requestFingerprint?: string
  matrixValues?: Record<string, string>
  taskId?: number
  taskStatus?: number
  taskErrorMsg?: string
}

export interface AiGenerationPlanRespVO {
  id: number
  requestId: string
  processId: number
  nodeCode: string
  styleId: number
  genType: number
  status: string
  approvedBy?: number
  approvedAt?: string | number
  secondaryApprovedBy?: number
  secondaryApprovedAt?: string | number
  itemCount?: number
  approvalThreshold?: number
  requiresSecondaryApproval?: boolean
  matrix?: AiGenerationPlanMatrixVO
  createTime?: string | number
  items: AiGenerationPlanItemRespVO[]
}

export interface AiGenerationPlanCallSummaryItemVO {
  planItemId: number
  itemIndex?: number
  label?: string
  matrixValues?: Record<string, string>
  taskId?: number
  taskStatus?: number
  totalCalls: number
  startedCalls: number
  succeededCalls: number
  failedCalls: number
  outcomeUnknownCalls: number
  calls: AiGenerationCallVO[]
}

export interface AiGenerationPlanCallSummaryRespVO {
  planId: number
  totalCalls: number
  startedCalls: number
  succeededCalls: number
  failedCalls: number
  outcomeUnknownCalls: number
  items: AiGenerationPlanCallSummaryItemVO[]
}

export interface AiGenerationPlanItemRetryReqVO {
  planItemId: number
  confirmedUnknownBilling?: boolean
  confirmReason?: string
  confirmedOverwrite?: boolean
}

export interface AiGenerationRetryOptions {
  modelId?: number
  confirmedUnknownBilling?: boolean
  confirmReason?: string
}

export const createAiGeneration = (data: AiGenerationCreateReqVO) => {
  return request.post<number>({ url: '/flymoo/ai-generation/create', data })
}

export const getAiGeneration = (id: number) => {
  return request.get<AiGenerationRespVO>({ url: '/flymoo/ai-generation/get', params: { id } })
}

export const getAiGenerationList = (processId: number, nodeCode: string) => {
  return request.get<AiGenerationRespVO[]>({
    url: '/flymoo/ai-generation/list',
    params: { processId, nodeCode }
  })
}

export const getAiGenerationCapability = (modelId?: number) => {
  return request.get<AiGenerationCapabilityVO>({
    url: '/flymoo/ai-generation/capability',
    params: { modelId }
  })
}

export const getTaskCalls = (taskId: number) => {
  return request.get<AiGenerationCallVO[]>({
    url: '/flymoo/ai-generation/calls',
    params: { taskId }
  })
}

// 后端 refresh/cancel 以 @RequestParam 接收 id（非 JSON body），故走 query 传参
export const refreshAiGeneration = (id: number) => {
  return request.post<AiGenerationRespVO>({ url: '/flymoo/ai-generation/refresh', params: { id } })
}

export const retryAiGeneration = (id: number, options: AiGenerationRetryOptions = {}) => {
  return request.post<boolean>({
    url: '/flymoo/ai-generation/retry',
    data: { id, ...options }
  })
}

export const cancelAiGeneration = (id: number) => {
  return request.post<boolean>({ url: '/flymoo/ai-generation/cancel', params: { id } })
}

export const previewAiGenerationPlan = (data: AiGenerationPlanCreateReqVO) => {
  return request.post<AiGenerationPlanRespVO>({
    url: '/flymoo/ai-generation/plan/preview',
    data
  })
}

export const getAiGenerationPlan = (id: number) => {
  return request.get<AiGenerationPlanRespVO>({
    url: '/flymoo/ai-generation/plan/get',
    params: { id }
  })
}

export const approveAiGenerationPlan = (id: number) => {
  return request.post<boolean>({ url: '/flymoo/ai-generation/plan/approve', params: { id } })
}

export const secondApproveAiGenerationPlan = (id: number) => {
  return request.post<boolean>({ url: '/flymoo/ai-generation/plan/second-approve', params: { id } })
}

export const cancelAiGenerationPlan = (id: number) => {
  return request.post<boolean>({ url: '/flymoo/ai-generation/plan/cancel', params: { id } })
}

export const retryAiGenerationPlanItem = (data: AiGenerationPlanItemRetryReqVO) => {
  return request.post<boolean>({ url: '/flymoo/ai-generation/plan/retry-item', data })
}

export const retryAiGenerationPlanFailed = (planId: number) => {
  return request.post<number>({
    url: '/flymoo/ai-generation/plan/retry-failed',
    params: { planId }
  })
}

export const getAiGenerationPlanCalls = (planId: number) => {
  return request.get<AiGenerationPlanCallSummaryRespVO>({
    url: '/flymoo/ai-generation/plan/calls',
    params: { planId }
  })
}

export const getAiGenerationCandidateList = (taskId: number) => {
  return request.get<AiGenerationCandidateVO[]>({
    url: '/flymoo/ai-generation/result/list',
    params: { taskId }
  })
}

export const selectAiGenerationCandidate = (data: AiGenerationCandidateReqVO) => {
  return request.post<AiGenerationCandidateVO>({
    url: '/flymoo/ai-generation/result/select',
    data
  })
}

export const discardAiGenerationCandidate = (data: AiGenerationCandidateReqVO) => {
  return request.post<boolean>({ url: '/flymoo/ai-generation/result/discard', data })
}

export const addAiGenerationRefinedCandidate = (data: AiGenerationRefineReqVO) => {
  return request.post<AiGenerationCandidateVO>({
    url: '/flymoo/ai-generation/result/refine',
    data
  })
}

export const writeBackAiGenerationSelected = (taskId: number) => {
  return request.post<boolean>({
    url: '/flymoo/ai-generation/result/writeback',
    params: { taskId }
  })
}
