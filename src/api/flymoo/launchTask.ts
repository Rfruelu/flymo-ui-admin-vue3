import request from '@/config/axios'
import type { StyleRespVO } from './launchStyle'

export interface LaunchTaskRespVO {
  taskId: string
  processId: number
  businessKey: string
  nodeCode: string
  nodeName: string
  developYear: string
  season: string
  mainPlatform: string
  keyStyle: boolean
  assigneeId: number
  planEndTime: number
  overdue: boolean
  frozen: boolean
  createTime: number
}

export interface LaunchTaskPageReqVO extends PageParam {
  nodeCode: string
  developYear?: string
  mainPlatform?: string
  creator?: string
  onlyMine?: boolean
}

export interface LaunchTaskDetailRespVO {
  taskId: string
  processId: number
  nodeCode: string
  formId?: number
  formData?: Record<string, unknown>
  outputs?: NodeOutputItemVO[]
  styles: StyleRespVO[]
  frozen: boolean
  waitingAction?: string
  waitingActionTaskId?: string
  waitingActionNodeCode?: string
  allowedDecisions: string[]
  branchType: string
  countersign?: CountersignInfoVO
  platforms?: PlatformReviewItemVO[]
  pageReworkMode?: boolean
  pageReworkRoute?: string
}

export interface PlatformReviewItemVO {
  platformCode: string
  assigneeId: number
  deadline?: number
  decision: string
  comment?: string
  reviewTime?: number
}

export interface CountersignRecordVO {
  operatorId: number
  decision: string
  comment?: string
  createTime?: number
}

export interface CountersignInfoVO {
  mode: string
  reviewerIds: number[]
  total: number
  completed: number
  allApproved?: boolean
  records: CountersignRecordVO[]
}

export interface NodeOutputItemVO {
  styleId: number
  outputCode: string
  dataType: string
  content: unknown
}

export interface PlatformDecisionVO {
  platformCode: string
  decision: string
  returnToStylingPlan?: boolean
}

export interface CompleteTaskReqVO {
  taskId: string
  decision: string
  comment?: string
  formData?: Record<string, unknown>
  outputs?: NodeOutputItemVO[]
  pageReworkRoute?: string
  platformDecision?: PlatformDecisionVO
}

export const getLaunchTaskPage = (params: LaunchTaskPageReqVO) => {
  return request.get<PageResult<LaunchTaskRespVO[]>>({ url: '/flymoo/launch-task/page', params })
}

export const getLaunchTask = (taskId: string) => {
  return request.get<LaunchTaskDetailRespVO>({ url: '/flymoo/launch-task/get', params: { taskId } })
}

export const completeLaunchTask = (data: CompleteTaskReqVO) => {
  return request.post<boolean>({ url: '/flymoo/launch-task/complete', data })
}

export const getRequirementVariables = (processId: number) => {
  return request.get<Record<string, string>>({
    url: '/flymoo/launch-task/requirement-variables',
    params: { processId }
  })
}
