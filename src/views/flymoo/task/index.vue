<template>
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="80px"
    >
      <el-form-item label="节点" prop="nodeCode">
        <el-select
          v-model="queryParams.nodeCode"
          class="!w-240px"
          :disabled="nodeLocked"
          @change="handleQuery"
        >
          <el-option
            v-if="nodeLocked"
            :label="getNodeLabel(presetNodeCode)"
            :value="presetNodeCode"
          />
          <template v-else>
            <el-option
              v-for="item in NODE_CODE_OPTIONS"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </template>
        </el-select>
      </el-form-item>
      <el-form-item label="开发年份" prop="developYear">
        <el-input
          v-model="queryParams.developYear"
          placeholder="请输入开发年份"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="主推平台" prop="mainPlatform">
        <el-input
          v-model="queryParams.mainPlatform"
          placeholder="请输入主推平台"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="仅我的待办" prop="onlyMine">
        <el-switch v-model="queryParams.onlyMine" @change="handleQuery" />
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
      <el-table-column label="节点" align="center" prop="nodeName" min-width="120">
        <template #default="scope">
          {{ scope.row.nodeName || getNodeLabel(scope.row.nodeCode) }}
        </template>
      </el-table-column>
      <el-table-column label="开发年份" align="center" prop="developYear" width="90" />
      <el-table-column label="季节" align="center" prop="season" width="70" />
      <el-table-column label="主推平台" align="center" prop="mainPlatform" width="110" />
      <el-table-column label="重点款" align="center" prop="keyStyle" width="80">
        <template #default="scope">
          <el-tag :type="scope.row.keyStyle ? 'danger' : 'info'">
            {{ scope.row.keyStyle ? '是' : '否' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="办理人" align="center" prop="assigneeId" width="90" />
      <el-table-column
        label="计划结束"
        align="center"
        prop="planEndTime"
        width="170"
        :formatter="dateFormatter"
      />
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
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        width="170"
        :formatter="dateFormatter"
      />
      <el-table-column label="操作" align="center" width="90" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="openDetail(scope.row.taskId)">办理</el-button>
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
import { dateFormatter } from '@/utils/formatTime'
import * as LaunchTaskApi from '@/api/flymoo/launchTask'
import { NODE_CODE_OPTIONS, getNodeLabel } from '../constants'
import TaskDetail from './TaskDetail.vue'

defineOptions({ name: 'FlymooLaunchTask' })

const route = useRoute()
// 节点菜单用 path 上的 ?nodeCode=XXX 预设节点（routerHelper 解析进 meta.query→route.query）；
// 任务中心无预设，节点下拉可选；预设时锁定下拉，避免误切到其它节点。
const presetNodeCode = computed(() => {
  const code = route.query.nodeCode
  return typeof code === 'string' && code ? code : ''
})
const nodeLocked = computed(() => !!presetNodeCode.value)

const loading = ref(true)
const total = ref(0)
const list = ref<LaunchTaskApi.LaunchTaskRespVO[]>([])
const queryParams = reactive<LaunchTaskApi.LaunchTaskPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  nodeCode: presetNodeCode.value || 'SAMPLE_DELIVERY',
  developYear: '',
  mainPlatform: '',
  onlyMine: true
})
const queryFormRef = ref()

const getList = async () => {
  loading.value = true
  try {
    const data = await LaunchTaskApi.getLaunchTaskPage(queryParams)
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
  queryFormRef.value.resetFields()
  queryParams.nodeCode = presetNodeCode.value || 'SAMPLE_DELIVERY'
  queryParams.onlyMine = true
  handleQuery()
}

const detailRef = ref()
const openDetail = (taskId: string) => {
  detailRef.value.open(taskId)
}

const rowClassName = ({ row }: { row: LaunchTaskApi.LaunchTaskRespVO }) =>
  row.overdue ? 'overdue-row' : ''

// 同一组件被 36 个节点菜单复用，切换菜单时按路由预设刷新节点（vue-router 复用实例时也生效）。
watch(
  () => route.query.nodeCode,
  (code) => {
    const next = typeof code === 'string' && code ? code : 'SAMPLE_DELIVERY'
    if (queryParams.nodeCode !== next) {
      queryParams.nodeCode = next
      handleQuery()
    }
  }
)

onMounted(getList)
</script>

<style scoped>
:deep(.el-table .overdue-row) {
  --el-table-tr-bg-color: var(--el-color-danger-light-9);
}
</style>