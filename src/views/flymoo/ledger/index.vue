<template>
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="80px"
    >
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
      <el-form-item label="开发年份" prop="developYear">
        <el-input
          v-model="queryParams.developYear"
          placeholder="请输入开发年份"
          clearable
          class="!w-160px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="季节" prop="season">
        <el-input
          v-model="queryParams.season"
          placeholder="请输入季节"
          clearable
          class="!w-140px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="主推平台" prop="mainPlatform">
        <el-input
          v-model="queryParams.mainPlatform"
          placeholder="请输入主推平台"
          clearable
          class="!w-160px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="流程状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-160px">
          <el-option
            v-for="item in PROCESS_STATUS_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="当前节点" prop="nodeCode">
        <el-select v-model="queryParams.nodeCode" placeholder="请选择节点" clearable class="!w-200px">
          <el-option
            v-for="item in NODE_CODE_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="仅看逾期" prop="onlyOverdue">
        <el-switch v-model="queryParams.onlyOverdue" @change="handleQuery" />
      </el-form-item>
      <el-form-item label="仅看冲突" prop="conflictOnly">
        <el-switch v-model="queryParams.conflictOnly" @change="handleQuery" />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" />重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <ContentWrap>
    <el-table v-loading="loading" :data="list" :row-class-name="rowClassName">
      <el-table-column label="业务单号" align="center" prop="businessKey" min-width="140" />
      <el-table-column label="款号" align="center" prop="styleNo" min-width="120">
        <template #default="scope">
          <span v-if="scope.row.styleId === 0" class="text-gray-400">未确认款式</span>
          <span v-else>{{ scope.row.styleNo }}</span>
        </template>
      </el-table-column>
      <el-table-column label="颜色" align="center" prop="color" width="100" />
      <el-table-column label="款式名" align="center" prop="styleName" min-width="140" show-overflow-tooltip />
      <el-table-column label="流程状态" align="center" prop="processStatus" width="90">
        <template #default="scope">
          <el-tag :type="getProcessStatusTag(scope.row.processStatus)">
            {{ scope.row.processStatusName || getProcessStatusLabel(scope.row.processStatus) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="当前节点" align="center" min-width="150">
        <template #default="scope">
          <template v-if="scope.row.activeTasks && scope.row.activeTasks.length">
            <el-tag
              :type="scope.row.overdue ? 'danger' : scope.row.frozen ? 'warning' : 'primary'"
              class="mr-4px"
            >
              {{ scope.row.currentNodeName || getNodeLabel(scope.row.currentNodeCode) }}
            </el-tag>
            <el-tooltip
              v-if="scope.row.activeTasks.length > 1"
              :content="activeTaskTooltip(scope.row)"
              placement="top"
            >
              <el-tag type="info">+{{ scope.row.activeTasks.length - 1 }}</el-tag>
            </el-tooltip>
          </template>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="责任人" align="center" prop="assigneeId" width="90">
        <template #default="scope">{{ scope.row.assigneeId ?? '-' }}</template>
      </el-table-column>
      <el-table-column label="停留时长" align="center" prop="stayMinutes" width="120">
        <template #default="scope">{{ formatStay(scope.row.stayMinutes) }}</template>
      </el-table-column>
      <el-table-column label="计划结束" align="center" prop="planEndTime" width="170">
        <template #default="scope">{{ formatNullableDate(scope.row.planEndTime) }}</template>
      </el-table-column>
      <el-table-column label="逾期" align="center" prop="overdue" width="80">
        <template #default="scope">
          <el-tag v-if="scope.row.overdue" type="danger">逾期</el-tag>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="冻结" align="center" prop="frozen" width="80">
        <template #default="scope">
          <el-tag v-if="scope.row.frozen" type="warning">冻结</el-tag>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="外部单号" align="center" prop="externalOrderNo" min-width="130">
        <template #default="scope">{{ scope.row.externalOrderNo || '-' }}</template>
      </el-table-column>
      <el-table-column label="最近驳回" align="center" min-width="150">
        <template #default="scope">
          <template v-if="scope.row.lastReject">
            <el-tooltip
              :content="rejectTooltip(scope.row.lastReject)"
              placement="top"
              :disabled="!scope.row.lastReject.comment"
            >
              <span>
                <el-tag type="danger" class="mr-4px">
                  {{ getDecisionLabel(scope.row.lastReject.decision) }}
                </el-tag>
                <span>{{ getNodeLabel(scope.row.lastReject.nodeCode) }}</span>
              </span>
            </el-tooltip>
          </template>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="冲突提示" align="center" min-width="120">
        <template #default="scope">
          <el-tooltip
            v-if="scope.row.conflict"
            :content="scope.row.conflictMessage"
            placement="top"
          >
            <el-tag type="danger">款号重复</el-tag>
          </el-tooltip>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="AI 任务" align="center" min-width="170">
        <template #default="scope">
          <el-tooltip
            v-if="scope.row.aiTaskCount"
            :content="aiTaskTooltip(scope.row)"
            placement="top"
          >
            <span>
              <el-tag type="info" class="mr-4px">共 {{ scope.row.aiTaskCount }}</el-tag>
              <el-tag v-if="scope.row.aiRunningCount" type="primary" class="mr-4px">
                进行中 {{ scope.row.aiRunningCount }}
              </el-tag>
              <el-tag v-if="scope.row.aiFailedCount" type="danger">
                失败 {{ scope.row.aiFailedCount }}
              </el-tag>
            </span>
          </el-tooltip>
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="140" fixed="right">
        <template #default="scope">
          <el-button
            v-if="scope.row.currentTaskId"
            link
            type="primary"
            @click="openDetail(scope.row.currentTaskId)"
          >
            办理
          </el-button>
          <el-button link type="primary" @click="viewProcess(scope.row.businessKey)">
            查看流程
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="getList"
    />
  </ContentWrap>

  <TaskDetail ref="detailRef" @success="getList" />
</template>

<script setup lang="ts">
import { formatNullableDate } from '@/utils/formatTime'
import * as LaunchLedgerApi from '@/api/flymoo/launchLedger'
import {
  NODE_CODE_OPTIONS,
  PROCESS_STATUS_OPTIONS,
  getDecisionLabel,
  getNodeLabel,
  getProcessStatusLabel,
  getProcessStatusTag
} from '../constants'
import TaskDetail from '../task/TaskDetail.vue'

defineOptions({ name: 'FlymooLaunchLedger' })

const router = useRouter()
const loading = ref(true)
const total = ref(0)
const list = ref<LaunchLedgerApi.LaunchLedgerRespVO[]>([])
const queryParams = reactive<LaunchLedgerApi.LaunchLedgerPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  businessKey: '',
  styleNo: '',
  color: '',
  developYear: '',
  season: '',
  mainPlatform: '',
  status: undefined,
  nodeCode: '',
  onlyOverdue: false,
  conflictOnly: false
})
const queryFormRef = ref()

const getList = async () => {
  loading.value = true
  try {
    const data = await LaunchLedgerApi.getLaunchLedgerPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

const resetQuery = () => {
  queryFormRef.value?.resetFields()
  queryParams.status = undefined
  queryParams.nodeCode = ''
  queryParams.onlyOverdue = false
  queryParams.conflictOnly = false
  handleQuery()
}

const detailRef = ref()
const openDetail = (taskId: string) => {
  detailRef.value.open(taskId)
}

const viewProcess = (businessKey: string) => {
  router.push({ path: '/flymoo/process', query: { businessKey } })
}

const formatStay = (minutes?: number) => {
  if (minutes === undefined || minutes === null) return '-'
  const total = Math.max(0, Math.floor(minutes))
  const days = Math.floor(total / 1440)
  const hours = Math.floor((total % 1440) / 60)
  const mins = total % 60
  if (days > 0) return `${days}天${hours}小时${mins}分`
  if (hours > 0) return `${hours}小时${mins}分`
  return `${mins}分钟`
}

const activeTaskTooltip = (row: LaunchLedgerApi.LaunchLedgerRespVO) =>
  (row.activeTasks || [])
    .map(
      (task) =>
        `${task.nodeName || getNodeLabel(task.nodeCode)}（责任人 ${task.assigneeId ?? '-'}，停留 ${formatStay(task.stayMinutes)}${task.overdue ? '，逾期' : ''}${task.frozen ? '，冻结' : ''}）`
    )
    .join('；')

const rejectTooltip = (reject: LaunchLedgerApi.LedgerRejectInfoVO) =>
  [reject.comment, reject.operatorId ? `操作人 ${reject.operatorId}` : '', formatNullableDate(reject.createTime, 'YYYY-MM-DD HH:mm:ss', '')]
    .filter(Boolean)
    .join(' / ')

const aiTaskTooltip = (row: LaunchLedgerApi.LaunchLedgerRespVO) =>
  (row.aiTasks || [])
    .map(
      (task) =>
        `#${task.id} ${task.nodeCode} ${task.genTypeName} ${task.statusName}${task.errorMsg ? `（${task.errorMsg}）` : ''}`
    )
    .join('；')

const rowClassName = ({ row }: { row: LaunchLedgerApi.LaunchLedgerRespVO }) => {
  if (row.overdue) return 'overdue-row'
  if (row.frozen) return 'frozen-row'
  if (row.conflict) return 'conflict-row'
  return ''
}

onMounted(getList)
</script>

<style scoped>
:deep(.el-table .overdue-row) {
  --el-table-tr-bg-color: var(--el-color-danger-light-9);
}
:deep(.el-table .frozen-row) {
  --el-table-tr-bg-color: var(--el-color-warning-light-9);
}
:deep(.el-table .conflict-row) {
  --el-table-tr-bg-color: var(--el-color-warning-light-8);
}
</style>
