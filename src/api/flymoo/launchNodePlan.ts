import request from '@/config/axios'

export interface NodePlanItemVO {
  nodeCode: string
  planStartTime?: number
  planEndTime?: number
  planDuration?: number
}

export interface NodePlanSaveReqVO {
  processId: number
  plans: NodePlanItemVO[]
}

export interface NodePlanRespVO {
  processId: number
  nodeCode: string
  planStartTime: number
  planEndTime: number
  planDuration: number
}

export const saveNodePlan = (data: NodePlanSaveReqVO) => {
  return request.post<boolean>({ url: '/flymoo/launch-node-plan/save', data })
}

export const getNodePlanList = (processId: number) => {
  return request.get<NodePlanRespVO[]>({ url: '/flymoo/launch-node-plan/list', params: { processId } })
}