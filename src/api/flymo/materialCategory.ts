import request from '@/config/axios'

export interface MaterialCategoryRespVO {
  id: number
  name: string
  type: number
  sort: number
  status: number
}

export interface MaterialCategorySaveReqVO {
  id?: number
  name: string
  type: number
  sort?: number
  status?: number
}

export const saveMaterialCategory = (data: MaterialCategorySaveReqVO) => {
  return request.post<number>({ url: '/flymo/material-category/save', data })
}

export const deleteMaterialCategory = (id: number) => {
  return request.delete<boolean>({ url: '/flymo/material-category/delete', params: { id } })
}

export const getMaterialCategoryList = (type?: number) => {
  return request.get<MaterialCategoryRespVO[]>({
    url: '/flymo/material-category/list',
    params: { type }
  })
}
