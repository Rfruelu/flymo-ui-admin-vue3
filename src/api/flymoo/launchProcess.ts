import request from '@/config/axios'

export interface LaunchTargetVO {
  platformCode: string
  assignee: number
  deadline: number
}

export interface LaunchProcessCreateReqVO {
  businessKey: string
  developYear: string
  season: string
  mainPlatform: string
  keyStyle: boolean
  sampleDeliveryStartTime: number
  assignees: Record<string, string>
  stylingPlanReviewerIds: number[]
  pageReviewerIds: number[]
  launchTargets: LaunchTargetVO[]
  needStillImageColorCorrection: boolean
  needVideoScriptProduction: boolean
}

export interface LaunchProcessRespVO {
  id: number
  processInstanceId: string
  businessKey: string
  developYear: string
  season: string
  mainPlatform: string
  keyStyle: boolean
  status: number
  sampleDeliveryStartTime: number
  createTime: number
}

export interface LaunchProcessPageReqVO extends PageParam {
  businessKey?: string
  developYear?: string
  status?: number
}

export const createLaunchProcess = (data: LaunchProcessCreateReqVO) => {
  return request.post<number>({ url: '/flymoo/launch-process/create', data })
}

export const getLaunchProcessPage = (params: LaunchProcessPageReqVO) => {
  return request.get<PageResult<LaunchProcessRespVO[]>>({
    url: '/flymoo/launch-process/page',
    params
  })
}

export interface LaunchProcessTerminateReqVO {
  id: number
  terminationReason: string
}

export interface TriggerManualBranchReqVO {
  id: number
  taskId: string
  manualPageAssignees: Record<string, string>
  manualPageReviewerIds: number[]
  manualLaunchTargets: LaunchTargetVO[]
}

export interface TriggerReshootReqVO {
  id: number
  taskId: string
  reshootAssignee: string
}

export const triggerManualBranch = (data: TriggerManualBranchReqVO) => {
  return request.post<boolean>({ url: '/flymoo/launch-process/trigger-manual-branch', data })
}

export const triggerReshoot = (data: TriggerReshootReqVO) => {
  return request.post<boolean>({ url: '/flymoo/launch-process/trigger-reshoot', data })
}

export const terminateLaunchProcess = (data: LaunchProcessTerminateReqVO) => {
  return request.post<boolean>({ url: '/flymoo/launch-process/terminate', data })
}