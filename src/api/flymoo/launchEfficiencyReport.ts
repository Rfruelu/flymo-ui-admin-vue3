import request from '@/config/axios'

export interface LaunchEfficiencyOverdueNodeVO {
  nodeCode: string
  overdueCount: number
  maxOverdueMinutes: number
}

export interface LaunchEfficiencyReportVO {
  reportDate: string
  startedProcessCount: number
  completedProcessCount: number
  styleCount: number
  taskRecordCount: number
  operatorCount: number
  avgTransferMinutes: number
  overdueNodeCount: number
  overdueNodes: LaunchEfficiencyOverdueNodeVO[]
  aiTaskCount: number
  aiSuccessCount: number
  aiFailedCount: number
  aiOutcomeUnknownCount: number
  aiCanceledCount: number
  aiRunningCount: number
  aiSuccessRate: number
  aiCallCount: number
  aiCallSuccessCount: number
  aiCallFailedCount: number
  aiCallOutcomeUnknownCount: number
  aiCallStartedCount: number
  sampleBorrowCount: number
  sampleReturnCount: number
  sampleReturnBoardCount: number
  sampleOverdueCount: number
  inventoryCompletedCount: number
  inventoryDiffCount: number
}

export interface LaunchEfficiencyReportReqVO {
  reportDate?: string
  businessKey?: string
  styleNo?: string
  color?: string
}

export const getLaunchEfficiencyReport = (params: LaunchEfficiencyReportReqVO) => {
  return request.get<LaunchEfficiencyReportVO>({
    url: '/flymoo/launch-efficiency-report/get',
    params
  })
}

export const exportLaunchEfficiencyReport = (params: LaunchEfficiencyReportReqVO) => {
  return request.download<Blob>({
    url: '/flymoo/launch-efficiency-report/export-excel',
    params
  })
}
