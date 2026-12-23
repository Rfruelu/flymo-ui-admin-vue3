import request from '@/config/axios'

export interface ImageAssetVO {
  materialId?: number
  url: string
  name?: string
}

export interface NodeOutputResolveReqVO {
  processId: number
  sourceNodeCode: string
  outputCode: string
  styleScope?: string
  styleId?: number
  expectedDataType?: string
}

export interface NodeOutputResolveRespVO {
  dataType: string
  content: any
  sourceNodeCode: string
  outputCode: string
}

export const resolveNodeOutput = (params: NodeOutputResolveReqVO) => {
  return request.get<NodeOutputResolveRespVO>({
    url: '/flymoo/launch-node-output/resolve',
    params
  })
}