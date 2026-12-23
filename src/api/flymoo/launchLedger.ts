import request from '@/config/axios'

export interface LedgerActiveTaskVO {
  taskId: string
  nodeCode: string
  nodeName: string
  assigneeId?: number
  createTime?: number
  planEndTime?: number
  overdue?: boolean
  stayMinutes?: number
  frozen?: boolean
}

export interface LedgerRejectInfoVO {
  nodeCode: string
  decision: string
  comment?: string
  operatorId?: number
  createTime?: number
}

export interface LedgerAiTaskVO {
  id: number
  nodeCode: string
  styleId: number
  genType: number
  genTypeName: string
  status: number
  statusName: string
  errorMsg?: string
  createTime?: number
  updateTime?: number
}

export interface LaunchLedgerRespVO {
  processId: number
  businessKey: string
  developYear?: string
  season?: string
  mainPlatform?: string
  keyStyle?: boolean
  processStatus: number
  processStatusName?: string
  processCreateTime?: number
  styleId: number
  styleNo?: string
  styleName?: string
  color?: string
  sort?: number
  currentTaskId?: string
  currentNodeCode?: string
  currentNodeName?: string
  assigneeId?: number
  stayMinutes?: number
  planEndTime?: number
  overdue?: boolean
  frozen?: boolean
  activeTasks?: LedgerActiveTaskVO[]
  externalOrderNo?: string
  lastReject?: LedgerRejectInfoVO
  conflict?: boolean
  conflictProcessIds?: number[]
  conflictBusinessKeys?: string[]
  conflictMessage?: string
  aiTaskCount?: number
  aiRunningCount?: number
  aiFailedCount?: number
  aiTasks?: LedgerAiTaskVO[]
  outputCount?: number
}

export interface LaunchLedgerPageReqVO extends PageParam {
  businessKey?: string
  styleNo?: string
  color?: string
  developYear?: string
  season?: string
  mainPlatform?: string
  status?: number
  nodeCode?: string
  onlyOverdue?: boolean
  conflictOnly?: boolean
}

export const getLaunchLedgerPage = (params: LaunchLedgerPageReqVO) => {
  return request.get<PageResult<LaunchLedgerRespVO[]>>({
    url: '/flymoo/launch-ledger/page',
    params
  })
}
