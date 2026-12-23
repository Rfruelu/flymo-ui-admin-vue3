import request from '@/config/axios'

export interface HealthRespVO {
  status: string
}

// 飞牛服装模块健康检查
export const getFlymoHealth = () => {
  return request.get<HealthRespVO>({ url: '/flymo/health' })
}
