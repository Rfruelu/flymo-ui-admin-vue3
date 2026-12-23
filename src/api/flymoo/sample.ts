import request from '@/config/axios'

export interface SampleRespVO {
  id: number
  sampleCode: string
  styleId: number
  processId: number
  styleNo: string
  styleName: string
  color: string
  status: number
  statusName?: string
  locationCode: string
  borrower?: string
  borrowDueTime?: number
  borrowedAt?: number
  inStockTime?: number
  overdue?: boolean
  overdueDays?: number
  remark?: string
  createTime?: number
}

export interface SampleSaveReqVO {
  id?: number
  sampleCode: string
  styleId?: number
  locationCode: string
  styleNo?: string
  color?: string
  remark?: string
}

export interface SamplePageReqVO extends PageParam {
  sampleCode?: string
  styleNo?: string
  color?: string
  status?: number
  locationCode?: string
  borrower?: string
  onlyOverdue?: boolean
}

export interface SampleTransitionReqVO {
  sampleCode: string
  action: string
  locationCode?: string
  borrower?: string
  borrowDueTime?: number | string
  remark?: string
}

export interface SampleFlowRespVO {
  id: number
  sampleId: number
  sampleCode: string
  action: string
  actionName?: string
  fromStatus?: number
  fromStatusName?: string
  toStatus: number
  toStatusName?: string
  operatorId?: number
  locationCode?: string
  borrower?: string
  borrowDueTime?: number
  remark?: string
  createTime?: number
}

export interface SampleStyleOptionRespVO {
  id: number
  processId: number
  styleNo: string
  styleName: string
  color: string
}

export interface SampleReturnBoardCandidateRespVO {
  sampleId: number
  sampleCode: string
  styleNo: string
  color: string
  status: number
  statusName?: string
  locationCode: string
  inStockTime?: number
  daysInStock?: number
  reason?: string
}

export interface SampleSalesPreviewReqVO {
  csvContent: string
  salesThreshold?: number
}

export interface SampleSalesPreviewRowVO {
  lineNo: number
  styleNo: string
  color: string
  sales: number
  suggestion: string
  matchedSampleCodes: string[]
}

export interface SampleSalesPreviewRespVO {
  salesThreshold: number
  rows: SampleSalesPreviewRowVO[]
}

export interface SampleInventoryRespVO {
  id: number
  inventoryNo: string
  scopeLocation?: string
  status: number
  statusName?: string
  itemCount?: number
  scannedCount?: number
  diffCount?: number
  operatorId?: number
  completedBy?: number
  completedTime?: number
  remark?: string
  createTime?: number
  items?: SampleInventoryItemRespVO[]
}

export interface SampleInventoryItemRespVO {
  id: number
  inventoryId: number
  sampleId: number
  sampleCode: string
  expectedStatus: number
  expectedStatusName?: string
  expectedLocation?: string
  scanned?: boolean
  actualLocation?: string
  scanOperatorId?: number
  scanTime?: number
  diffType?: string
  diffTypeName?: string
  remark?: string
}

export interface SampleInventoryPageReqVO extends PageParam {
  inventoryNo?: string
  status?: number
}

export interface SampleInventoryCreateReqVO {
  scopeLocation?: string
  remark?: string
}

export interface SampleInventoryScanReqVO {
  inventoryId: number
  sampleCode: string
  actualLocation?: string
  remark?: string
}

export interface SampleInventoryCompleteReqVO {
  inventoryId: number
}

export const getSamplePage = (params: SamplePageReqVO) => {
  return request.get<PageResult<SampleRespVO[]>>({ url: '/flymoo/sample/page', params })
}

export const saveSample = (data: SampleSaveReqVO) => {
  return request.post<number>({ url: '/flymoo/sample/save', data })
}

export const transitionSample = (data: SampleTransitionReqVO) => {
  return request.post<boolean>({ url: '/flymoo/sample/transition', data })
}

export const getSampleFlowList = (sampleId: number) => {
  return request.get<SampleFlowRespVO[]>({
    url: '/flymoo/sample/flow-list',
    params: { sampleId }
  })
}

export const getSampleStyleOptions = () => {
  return request.get<SampleStyleOptionRespVO[]>({ url: '/flymoo/sample/style-options' })
}

export const getReturnBoardCandidates = (days?: number) => {
  return request.get<SampleReturnBoardCandidateRespVO[]>({
    url: '/flymoo/sample/return-board/candidates',
    params: { days }
  })
}

export const previewSalesRule = (data: SampleSalesPreviewReqVO) => {
  return request.post<SampleSalesPreviewRespVO>({
    url: '/flymoo/sample/return-board/sales-preview',
    data
  })
}

export const createSampleInventory = (data: SampleInventoryCreateReqVO) => {
  return request.post<number>({ url: '/flymoo/sample-inventory/create', data })
}

export const getSampleInventoryPage = (params: SampleInventoryPageReqVO) => {
  return request.get<PageResult<SampleInventoryRespVO[]>>({
    url: '/flymoo/sample-inventory/page',
    params
  })
}

export const getSampleInventory = (id: number) => {
  return request.get<SampleInventoryRespVO>({
    url: '/flymoo/sample-inventory/get',
    params: { id }
  })
}

export const scanSampleInventory = (data: SampleInventoryScanReqVO) => {
  return request.post<boolean>({ url: '/flymoo/sample-inventory/scan', data })
}

export const completeSampleInventory = (data: SampleInventoryCompleteReqVO) => {
  return request.post<boolean>({ url: '/flymoo/sample-inventory/complete', data })
}
