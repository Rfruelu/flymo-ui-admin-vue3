import request from '@/config/axios'

export interface PromptCategoryVO {
  id?: number
  name: string
  description?: string
  createTime?: Date
}

export const getPromptCategoryList = () => {
  return request.get<PromptCategoryVO[]>({ url: '/flymo/prompt-category/list' })
}

export const savePromptCategory = (data: PromptCategoryVO) => {
  return request.post<number>({ url: '/flymo/prompt-category/save', data })
}

export const deletePromptCategory = (id: number) => {
  return request.delete<boolean>({ url: '/flymo/prompt-category/delete?id=' + id })
}