import request from '@/config/axios'

export interface PromptCategoryVO {
  id?: number
  name: string
  description?: string
  createTime?: Date
}

export const getPromptCategoryList = () => {
  return request.get<PromptCategoryVO[]>({ url: '/flymoo/prompt-category/list' })
}

export const savePromptCategory = (data: PromptCategoryVO) => {
  return request.post<number>({ url: '/flymoo/prompt-category/save', data })
}

export const deletePromptCategory = (id: number) => {
  return request.delete<boolean>({ url: '/flymoo/prompt-category/delete?id=' + id })
}