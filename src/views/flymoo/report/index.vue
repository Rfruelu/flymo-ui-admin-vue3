<template>
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="80px"
    >
      <el-form-item label="报表日期" prop="reportDate">
        <el-date-picker
          v-model="queryParams.reportDate"
          type="date"
          value-format="YYYY-MM-DD"
          format="YYYY-MM-DD"
          placeholder="默认当天"
          clearable
          class="!w-160px"
        />
      </el-form-item>
      <el-form-item label="业务单号" prop="businessKey">
        <el-input
          v-model="queryParams.businessKey"
          placeholder="请输入业务单号"
          clearable
          class="!w-200px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="款号" prop="styleNo">
        <el-input
          v-model="queryParams.styleNo"
          placeholder="请输入款号"
          clearable
          class="!w-180px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="颜色" prop="color">
        <el-input
          v-model="queryParams.color"
          placeholder="请输入颜色"
          clearable
          class="!w-160px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item>
        <el-button :loading="loading" @click="handleQuery">
          <Icon icon="ep:search" class="mr-5px" />查询
        </el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" />重置</el-button>
        <el-button
          v-hasPermi="['flymoo:launch-efficiency-report:export']"
          type="primary"
          :loading="exporting"
          @click="handleExport"
        >
          <Icon icon="ep:download" class="mr-5px" />导出 Excel
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <ContentWrap v-loading="loading">
    <div class="mb-8px text-13px text-gray-500">
      统计口径：按自然日 [00:00, 次日 00:00) 事件发生时间；超期未还为当前快照；AI 调用账本仅统计调用次数（账本无费用字段）。
    </div>

    <template v-if="report">
      <div class="mb-8px font-semibold">流程与节点（报表日期：{{ report.reportDate }}）</div>
      <el-descriptions :column="4" border size="small" class="mb-16px">
        <el-descriptions-item label="流程启动数">{{ report.startedProcessCount }}</el-descriptions-item>
        <el-descriptions-item label="流程完成数">{{ report.completedProcessCount }}</el-descriptions-item>
        <el-descriptions-item label="款式数">{{ report.styleCount }}</el-descriptions-item>
        <el-descriptions-item label="节点办理次数">{{ report.taskRecordCount }}</el-descriptions-item>
        <el-descriptions-item label="办理人数">{{ report.operatorCount }}</el-descriptions-item>
        <el-descriptions-item label="平均停留时长（分钟）">
          {{ formatDecimal(report.avgTransferMinutes) }}
        </el-descriptions-item>
        <el-descriptions-item label="超期节点计划数">{{ report.overdueNodeCount }}</el-descriptions-item>
      </el-descriptions>

      <div class="mb-8px font-semibold">超期节点 TOP 10</div>
      <el-table :data="report.overdueNodes || []" size="small" class="mb-16px">
        <el-table-column label="节点" min-width="200">
          <template #default="scope">
            <span>{{ getNodeLabel(scope.row.nodeCode) }}</span>
            <span class="ml-4px text-gray-400">（{{ scope.row.nodeCode }}）</span>
          </template>
        </el-table-column>
        <el-table-column label="逾期计划数" align="center" prop="overdueCount" width="140" />
        <el-table-column
          label="最长超期（分钟）"
          align="center"
          prop="maxOverdueMinutes"
          width="160"
        />
      </el-table>

      <div class="mb-8px font-semibold">AI 产出</div>
      <el-descriptions :column="4" border size="small" class="mb-16px">
        <el-descriptions-item label="生成任务数">{{ report.aiTaskCount }}</el-descriptions-item>
        <el-descriptions-item label="成功">{{ report.aiSuccessCount }}</el-descriptions-item>
        <el-descriptions-item label="失败">{{ report.aiFailedCount }}</el-descriptions-item>
        <el-descriptions-item label="结果未知">{{ report.aiOutcomeUnknownCount }}</el-descriptions-item>
        <el-descriptions-item label="已取消">{{ report.aiCanceledCount }}</el-descriptions-item>
        <el-descriptions-item label="进行中">{{ report.aiRunningCount }}</el-descriptions-item>
        <el-descriptions-item label="成功率（%）">
          {{ formatDecimal(report.aiSuccessRate) }}
        </el-descriptions-item>
        <el-descriptions-item label="调用账本次数">{{ report.aiCallCount }}</el-descriptions-item>
        <el-descriptions-item label="调用成功">{{ report.aiCallSuccessCount }}</el-descriptions-item>
        <el-descriptions-item label="调用失败">{{ report.aiCallFailedCount }}</el-descriptions-item>
        <el-descriptions-item label="调用结果未知">
          {{ report.aiCallOutcomeUnknownCount }}
        </el-descriptions-item>
        <el-descriptions-item label="调用未完成">{{ report.aiCallStartedCount }}</el-descriptions-item>
      </el-descriptions>

      <div class="mb-8px font-semibold">样衣与盘点</div>
      <el-descriptions :column="4" border size="small">
        <el-descriptions-item label="借出次数">{{ report.sampleBorrowCount }}</el-descriptions-item>
        <el-descriptions-item label="归还次数">{{ report.sampleReturnCount }}</el-descriptions-item>
        <el-descriptions-item label="退板次数">{{ report.sampleReturnBoardCount }}</el-descriptions-item>
        <el-descriptions-item label="超期未还（当前）">{{ report.sampleOverdueCount }}</el-descriptions-item>
        <el-descriptions-item label="盘点完成数">{{ report.inventoryCompletedCount }}</el-descriptions-item>
        <el-descriptions-item label="盘点差异数">{{ report.inventoryDiffCount }}</el-descriptions-item>
      </el-descriptions>
    </template>
  </ContentWrap>
</template>

<script setup lang="ts">
import download from '@/utils/download'
import * as LaunchEfficiencyReportApi from '@/api/flymoo/launchEfficiencyReport'
import { getNodeLabel } from '../constants'

defineOptions({ name: 'FlymooLaunchEfficiencyReport' })

const message = useMessage()

const today = () => {
  const d = new Date()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}

const loading = ref(true)
const exporting = ref(false)
const report = ref<LaunchEfficiencyReportApi.LaunchEfficiencyReportVO>()
const queryParams = reactive<LaunchEfficiencyReportApi.LaunchEfficiencyReportReqVO>({
  reportDate: today(),
  businessKey: '',
  styleNo: '',
  color: ''
})
const queryFormRef = ref()

const formatDecimal = (value?: number) => {
  if (value === undefined || value === null) return '-'
  return Number(value).toFixed(1)
}

const getReport = async () => {
  loading.value = true
  try {
    report.value = await LaunchEfficiencyReportApi.getLaunchEfficiencyReport(queryParams)
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  getReport()
}

const resetQuery = () => {
  queryFormRef.value?.resetFields()
  queryParams.reportDate = today()
  queryParams.businessKey = ''
  queryParams.styleNo = ''
  queryParams.color = ''
  handleQuery()
}

const handleExport = async () => {
  exporting.value = true
  try {
    const data = await LaunchEfficiencyReportApi.exportLaunchEfficiencyReport(queryParams)
    download.excel(data, `上新效率日报-${queryParams.reportDate || today()}.xls`)
    message.success('导出成功')
  } finally {
    exporting.value = false
  }
}

onMounted(() => {
  getReport()
})
</script>
