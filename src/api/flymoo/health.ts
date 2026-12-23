import request from '@/config/axios'

export interface HealthRespVO {
  status: string
}

// 飞飞牛模块健康检查
export const getFlymooHealth = () => {
  return request.get<HealthRespVO>({ url: '/flymoo/health' })
}
