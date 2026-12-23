import request from '@/config/axios'

export interface StyleRespVO {
  id: number
  processId: number
  styleNo: string
  styleName: string
  color: string
  sort: number
}

export interface StyleConfirmItemVO {
  styleNo: string
  styleName: string
  color: string
  sort: number
}

export interface StyleConfirmReqVO {
  processId: number
  taskId: string
  styles: StyleConfirmItemVO[]
}

export const confirmLaunchStyle = (data: StyleConfirmReqVO) => {
  return request.post<StyleRespVO[]>({ url: '/flymoo/launch-style/confirm', data })
}

export const getLaunchStyleList = (processId: number) => {
  return request.get<StyleRespVO[]>({ url: '/flymoo/launch-style/list', params: { processId } })
}
