import request from '@/config/axios'

export interface PromptVariableVO {
  name: string
  label?: string
  required?: boolean
  defaultValue?: string
}

export interface PromptVO {
  id?: number
  categoryId: number
  templateCode?: string
  version?: number
  name: string
  systemPrompt?: string
  userPrompt?: string
  negativePrompt?: string
  variables?: PromptVariableVO[]
  targetNode?: string
  modelCapability?: string
  description?: string
  status?: number
  createTime?: Date
}

export interface PromptPageReqVO extends PageParam {
  categoryId?: number
  templateCode?: string
  name?: string
  status?: number
}

export interface PromptAssistReqVO {
  requestId?: string
  chatModelId?: number
  requirement: string
  visualRequirement?: string
  originalPrompt?: string
}

export interface PromptAssistRespVO {
  degraded?: boolean
  status?: string
  message?: string
  prompt?: string
  negativePrompt?: string
  subject?: string
  color?: string
  fabric?: string
  scene?: string
  light?: string
  composition?: string
  action?: string
  rawRequirement?: string
  callId?: number
}

export const assistPrompt = (data: PromptAssistReqVO) => {
  return request.post<PromptAssistRespVO>({ url: '/flymoo/prompt/assist', data })
}

export const getPromptPage = (params: PromptPageReqVO) => {
  return request.get<PageResult<PromptVO[]>>({ url: '/flymoo/prompt/page', params })
}

export const getPromptVersions = (templateCode: string) => {
  return request.get<PromptVO[]>({ url: '/flymoo/prompt/versions', params: { templateCode } })
}

export const savePrompt = (data: PromptVO) => {
  return request.post<number>({ url: '/flymoo/prompt/save', data })
}

export const deletePrompt = (id: number) => {
  return request.delete<boolean>({ url: '/flymoo/prompt/delete?id=' + id })
}

// 启停为 007 工单要求，§2.5 未定义该接口，按芋道 update-status 约定扩展
export const updatePromptStatus = (id: number, status: number) => {
  return request.put<boolean>({ url: '/flymoo/prompt/update-status', data: { id, status } })
}
