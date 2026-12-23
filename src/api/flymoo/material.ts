import request from '@/config/axios'

export interface MaterialRespVO {
  id: number
  categoryId: number
  materialType: number
  name: string
  fileUrl: string
  resolution: string
  source: number
  styleNo: string
  color: string
  createTime: number
}

export interface MaterialSaveReqVO {
  id?: number
  categoryId: number
  name: string
  fileUrl: string
  resolution?: string
  styleNo?: string
  color?: string
  source?: number
}

export interface MaterialPageReqVO extends PageParam {
  categoryId?: number
  materialType?: number
  name?: string
  styleNo?: string
  color?: string
}

export const saveMaterial = (data: MaterialSaveReqVO) => {
  return request.post<number>({ url: '/flymoo/material/save', data })
}

// 契约未定 body 还是 query，两处同时传，兼容 @RequestBody 与 @RequestParam 两种实现
export const updateMaterialCategory = (id: number, categoryId: number) => {
  return request.post<boolean>({
    url: '/flymoo/material/update-category',
    params: { id, categoryId },
    data: { id, categoryId }
  })
}

export const deleteMaterial = (id: number) => {
  return request.delete<boolean>({ url: '/flymoo/material/delete', params: { id } })
}

export const getMaterialPage = (params: MaterialPageReqVO) => {
  return request.get<PageResult<MaterialRespVO[]>>({ url: '/flymoo/material/page', params })
}
